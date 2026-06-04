from re import L
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import shap
import joblib
import os

class DropoutPredictor:
    def __init__(self):
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.is_trained = False
        self.explainer = None
        
    def train(self, df):
        """Train the model on the provided dataframe"""
        # Assume df has columns: gpa, attendance, engagement_score, dropout (target)
        features = ['gpa', 'attendance', 'engagement_score']
        X = df[features]
        y = df['dropout']
        
        self.model.fit(X, y)
        self.is_trained = True
        
        # Initialize SHAP explainer
        self.explainer = shap.TreeExplainer(self.model)
        
        # Save model
        os.makedirs('ml_artifacts', exist_ok=True)
        joblib.dump(self.model, 'ml_artifacts/rf_model.pkl')
        
    def predict_risk(self, gpa, attendance, engagement_score):
        """Predict probability of dropout (risk score)"""
        if not self.is_trained:
            # Fallback mock prediction if model isn't trained yet
            base_risk = 0.5
            if gpa < 2.5: base_risk += 0.2
            if attendance < 80: base_risk += 0.2
            return min(base_risk, 1.0) * 100
            
        X = pd.DataFrame({
            'gpa': [gpa],
            'attendance': [attendance],
            'engagement_score': [engagement_score]
        })
        
        # Get probability of class 1 (dropout)
        prob = self.model.predict_proba(X)[0][1]
        return prob * 100
        
    def get_shap_values(self, gpa, attendance, engagement_score):
        """Get SHAP explanations for a single prediction"""
        if not self.is_trained:
            return {
                "gpa_impact": -0.15 if gpa > 3.0 else 0.2,
                "attendance_impact": -0.2 if attendance > 85 else 0.25,
                "engagement_impact": -0.1 if engagement_score > 70 else 0.15
            }
            
        X = pd.DataFrame({
            'gpa': [gpa],
            'attendance': [attendance],
            'engagement_score': [engagement_score]
        })
        
        shap_values = self.explainer.shap_values(X)
        
        # Return SHAP impacts (simplified for API)
        # Note: Depending on shap version, structure might vary. Assuming binary classification shape.
        vals = shap_values[1][0] if isinstance(shap_values, list) else shap_values[0]
        
        return {
            "gpa_impact": float(vals[0]),
            "attendance_impact": float(vals[1]),
            "engagement_impact": float(vals[2])
        }

# Global instance
predictor = DropoutPredictor()
