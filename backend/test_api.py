import requests
import json

BASE_URL = "http://127.0.0.1:8000"

def test_api():
    print("Starting API tests...")
    
    # 1. Reset database / upload a student first via CSV format
    # Let's register a teacher
    print("\n--- Testing Teacher Signup ---")
    teacher_signup_payload = {
        "email": "teacher_test@school.edu",
        "password": "password123",
        "role": "teacher"
    }
    r = requests.post(f"{BASE_URL}/api/auth/signup", json=teacher_signup_payload)
    print("Signup Status:", r.status_code)
    print("Signup Response:", r.json())
    assert r.status_code == 200, "Teacher signup failed"

    # 2. Login Teacher
    print("\n--- Testing Teacher Login ---")
    teacher_login_payload = {
        "email": "teacher_test@school.edu",
        "password": "password123",
        "role": "teacher"
    }
    r = requests.post(f"{BASE_URL}/api/auth/login", json=teacher_login_payload)
    print("Login Status:", r.status_code)
    login_data = r.json()
    print("Login Response:", login_data)
    assert r.status_code == 200, "Teacher login failed"
    teacher_token = login_data["access_token"]

    # 3. Upload CSV as Teacher
    print("\n--- Testing CSV Upload ---")
    csv_content = """name,gpa,attendance,engagement_score,student_id,email,phone
John Doe,2.1,65,40,STU1001,john@example.com,+1234567890
Alice Smith,3.8,95,85,STU1002,alice@example.com,+1234567891
"""
    files = {"file": ("test_students.csv", csv_content, "text/csv")}
    r = requests.post(f"{BASE_URL}/upload-csv", files=files)
    print("Upload Status:", r.status_code)
    print("Upload Response:", r.json())
    assert r.status_code == 200, "CSV upload failed"

    # 4. Signup Student (STU1001)
    print("\n--- Testing Student Signup ---")
    student_signup_payload = {
        "email": "john@example.com",
        "password": "password123",
        "role": "student",
        "student_id": "STU1001",
        "phone_number": "+1234567890"
    }
    r = requests.post(f"{BASE_URL}/api/auth/signup", json=student_signup_payload)
    print("Signup Status:", r.status_code)
    print("Signup Response:", r.json())
    assert r.status_code == 200 or "already registered" in r.text, "Student signup failed"

    # 5. Login Student
    print("\n--- Testing Student Login ---")
    student_login_payload = {
        "email": "john@example.com",
        "password": "password123",
        "role": "student"
      }
    r = requests.post(f"{BASE_URL}/api/auth/login", json=student_login_payload)
    print("Login Status:", r.status_code)
    student_login_data = r.json()
    print("Login Response:", student_login_data)
    assert r.status_code == 200, "Student login failed"
    student_token = student_login_data["access_token"]

    # 6. Fetch Student's Own Risk Analysis
    print("\n--- Testing Student Risk Analysis Endpoint ---")
    headers = {"Authorization": f"Bearer {student_token}"}
    r = requests.get(f"{BASE_URL}/api/student/my-risk-analysis", headers=headers)
    print("Risk Analysis Status:", r.status_code)
    analysis_data = r.json()
    print("Risk Analysis Response (GPA, Attendance, Risk Score, SHAP):")
    print(json.dumps(analysis_data, indent=2))
    assert r.status_code == 200, "Fetching risk analysis failed"
    assert "shap_values" in analysis_data, "SHAP values missing in response"
    assert "gpa_impact" in analysis_data["shap_values"], "gpa_impact missing in SHAP values"
    
    print("\nALL API TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_api()
