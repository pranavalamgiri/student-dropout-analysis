import os
import pandas as pd
from models.database import SessionLocal, Student, User

def reset_and_seed():
    db = SessionLocal()
    try:
        # 1. Clear students table
        print("Clearing 'students' table...")
        db.query(Student).delete()
        
        # 2. Clear student user accounts (keep teachers)
        print("Clearing 'users' with role 'student'...")
        db.query(User).filter(User.role == 'student').delete()
        
        db.commit()
        
        # 3. Read sample_students.csv
        csv_path = os.path.join("..", "sample_students.csv")
        if not os.path.exists(csv_path):
            csv_path = "sample_students.csv"
            
        print(f"Reading student data from {csv_path}...")
        df = pd.read_csv(csv_path)
        
        # 4. Insert students
        added_count = 0
        from ml.model import predictor
        for idx, row in df.iterrows():
            gpa = float(row['gpa'])
            attendance = float(row['attendance'])
            engagement_score = float(row['engagement_score'])
            name = row['name']
            
            email = row.get('email')
            if pd.isna(email) or not email:
                email = f"{name.lower().replace(' ', '')}@school.edu"
                
            phone = row.get('phone')
            if pd.isna(phone) or not phone:
                phone = f"+15550100{idx:02d}"
                
            student_id = row.get('student_id')
            if pd.isna(student_id) or not student_id:
                student_id = f"STU{1000 + idx}"
            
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
        print(f"Successfully added {added_count} students to the database!")
        
    except Exception as e:
        db.rollback()
        print(f"Error during seeding: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    reset_and_seed()
