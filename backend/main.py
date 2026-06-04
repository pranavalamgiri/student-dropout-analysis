from fastapi import FastAPI, Depends, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
import pandas as pd
import io
from datetime import datetime, timedelta
from jose import JWTError, jwt
from fastapi.security import OAuth2PasswordBearer
import bcrypt

from pydantic import BaseModel

from models.database import SessionLocal, Student, User, engine, Base
from ml.model import predictor

app = FastAPI(title="Student Dropout Predictor API")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For dev purposes
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT Security Configurations
SECRET_KEY = "super-secret-key-for-dropout-analysis-system"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 600 # 10 hours for development ease

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Helper Functions using direct bcrypt
def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not token:
        raise credentials_exception
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        role: str = payload.get("role")
        student_id: Optional[str] = payload.get("student_id")
        if email is None or role is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise credentials_exception
    return user

# Pydantic Schemas
class SignupRequest(BaseModel):
    email: str
    password: str
    role: str  # 'teacher' or 'student'
    student_id: Optional[str] = None
    phone_number: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str
    role: str  # 'teacher' or 'student'

# API Endpoints
@app.get("/")
def read_root():
    return {"message": "Welcome to Student Dropout Predictor API with JWT Authentication"}

@app.post("/api/auth/signup")
def signup(request: SignupRequest, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == request.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email is already registered")
    
    # Validation if user registers as a student
    if request.role == "student":
        if not request.student_id:
            raise HTTPException(status_code=400, detail="Student ID is required for student registration")
        if not request.phone_number:
            raise HTTPException(status_code=400, detail="Phone number is required for student registration")
            
        # Verify student exists in the database
        student_rec = db.query(Student).filter(Student.student_id == request.student_id).first()
        if not student_rec:
            raise HTTPException(status_code=404, detail=f"Student ID {request.student_id} is not registered in the system. Contact faculty.")
            
        # Update student record details if they were empty or different
        if not student_rec.email:
            student_rec.email = request.email
        if not student_rec.phone:
            student_rec.phone = request.phone_number
            
        db.commit()
    
    # Hash password & create user
    hashed_password = get_password_hash(request.password)
    db_user = User(
        email=request.email,
        password_hash=hashed_password,
        role=request.role,
        student_id=request.student_id if request.role == "student" else None
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return {"message": "User registered successfully", "email": db_user.email}

@app.post("/api/auth/login")
def login(request: LoginRequest, db: Session = Depends(get_db)):
    from sqlalchemy import or_
    db_user = db.query(User).filter(
        or_(User.email == request.email, User.student_id == request.email)
    ).first()
    if not db_user or not verify_password(request.password, db_user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email/student ID or password")
        
    if db_user.role != request.role:
        raise HTTPException(status_code=401, detail=f"Incorrect role selection. Account is registered as a {db_user.role}.")
        
    access_token = create_access_token(
        data={"sub": db_user.email, "role": db_user.role, "student_id": db_user.student_id}
    )
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "email": db_user.email,
            "role": db_user.role,
            "student_id": db_user.student_id
        }
    }

@app.post("/upload-csv")
async def upload_csv(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
        
        # Expecting columns: name, gpa, attendance, engagement_score
        required_cols = ['name', 'gpa', 'attendance', 'engagement_score']
        if not all(col in df.columns for col in required_cols):
            raise HTTPException(status_code=400, detail=f"CSV must contain columns: {required_cols}")
            
        # Clear existing students and their associated student user accounts
        db.query(Student).delete()
        db.query(User).filter(User.role == 'student').delete()
        
        seen_student_ids = set()
        seen_emails = set()
        added_count = 0
        for idx, row in df.iterrows():
            gpa = float(row['gpa'])
            attendance = float(row['attendance'])
            engagement_score = float(row['engagement_score'])
            name = row['name']
            
            # Optional columns
            email = row.get('email')
            if pd.isna(email) or not email:
                email = f"{name.lower().replace(' ', '')}@school.edu"
                
            phone = row.get('phone')
            if pd.isna(phone) or not phone:
                phone = f"+15550100{idx:02d}"
                
            student_id = row.get('student_id')
            if pd.isna(student_id) or not student_id:
                student_id = f"STU{1000 + idx}"
            
            # Skip if duplicate inside the CSV to avoid unique constraint violations
            if student_id in seen_student_ids or email in seen_emails:
                continue
            seen_student_ids.add(student_id)
            seen_emails.add(email)
            
            risk_score = predictor.predict_risk(gpa, attendance, engagement_score)
            is_at_risk = risk_score > 50
            
            student = Student(
                student_id=student_id,
                name=name,
                gpa=gpa,
                attendance=attendance,
                engagement_score=engagement_score,
                risk_score=risk_score,
                is_at_risk=is_at_risk,
                email=email,
                phone=phone
            )
            db.add(student)
            added_count += 1
            
        db.commit()
        return {"message": f"Successfully processed {added_count} students"}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/students")
def get_students(db: Session = Depends(get_db)):
    students = db.query(Student).all()
    return students

@app.get("/student/{student_id}/shap")
def get_student_shap(student_id: str, db: Session = Depends(get_db)):
    # Find by student_id instead of integer ID
    student = db.query(Student).filter(Student.student_id == student_id).first()
    if not student:
        # Try integer lookup just in case
        student = db.query(Student).filter(Student.id == int(student_id) if student_id.isdigit() else False).first()
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        
    shap_vals = predictor.get_shap_values(student.gpa, student.attendance, student.engagement_score)
    return {
        "student_id": student.student_id,
        "name": student.name,
        "risk_score": student.risk_score,
        "shap_values": shap_vals
    }

@app.get("/api/student/my-risk-analysis")
def get_my_risk_analysis(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Access denied. Only students can access this endpoint.")
    
    if not current_user.student_id:
        raise HTTPException(status_code=400, detail="User account is not linked to any student record.")
        
    student = db.query(Student).filter(Student.student_id == current_user.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student record not found.")
        
    shap_vals = predictor.get_shap_values(student.gpa, student.attendance, student.engagement_score)
    return {
        "student_id": student.student_id,
        "name": student.name,
        "gpa": student.gpa,
        "attendance": student.attendance,
        "engagement_score": student.engagement_score,
        "risk_score": student.risk_score,
        "is_at_risk": student.is_at_risk,
        "email": student.email,
        "phone": student.phone,
        "shap_values": shap_vals
    }
