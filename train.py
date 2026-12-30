import joblib
import numpy as np
import pandas as pd
from sklearn.calibration import CalibratedClassifierCV
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import classification_report, fbeta_score, precision_recall_curve
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBClassifier

# Cleaning (same as the notebook)
df = pd.read_csv("credit_risk_dataset.csv").drop_duplicates()
df = df[(df["person_age"] >= 18) & (df["person_age"] <= 100)]
df = df[(df["person_emp_length"] <= df["person_age"]) & (df["person_emp_length"] <= 60)]
df = df[df["loan_amnt"] > 0]

X = df.drop("loan_status", axis=1)
y = df["loan_status"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

numeric_cols = ["person_age", "person_income", "person_emp_length", "loan_amnt",
                "loan_int_rate", "loan_percent_income", "cb_person_cred_hist_length"]
categorical_cols = ["person_home_ownership", "loan_intent", "loan_grade",
                    "cb_person_default_on_file"]

preprocessor = ColumnTransformer([
    ("num", Pipeline([("imputer", SimpleImputer(strategy="median"))]), numeric_cols),
    ("cat", Pipeline([
        ("imputer", SimpleImputer(strategy="constant", fill_value="Missing")),
        ("onehot", OneHotEncoder(handle_unknown="ignore")),
    ]), categorical_cols),
])

neg, pos = np.bincount(y_train)

# Best parameters from your random search
model = Pipeline([
    ("preprocessor", preprocessor),
    ("classifier", XGBClassifier(
        colsample_bytree=0.6474649685126966,
        gamma=0.6682330821261068,
        learning_rate=0.05262673968315156,
        max_depth=6,
        min_child_weight=8,
        n_estimators=564,
        subsample=0.9641867489293113,
        scale_pos_weight=neg / pos,
        random_state=42,
    )),
])

calibrated_model = CalibratedClassifierCV(model, method="sigmoid", cv=5)
calibrated_model.fit(X_train, y_train)

# F2 threshold, chosen on training data only
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
train_proba = cross_val_predict(
    calibrated_model, X_train, y_train, cv=cv, method="predict_proba"
)[:, 1]
_, _, thresholds = precision_recall_curve(y_train, train_proba)
scores = [fbeta_score(y_train, train_proba >= t, beta=2) for t in thresholds]
best_threshold = float(thresholds[np.argmax(scores)])

test_pred = calibrated_model.predict_proba(X_test)[:, 1] >= best_threshold
print("Threshold:", best_threshold)
print(classification_report(y_test, test_pred))

joblib.dump(calibrated_model, "credit_risk_model.pkl")
joblib.dump(best_threshold, "best_threshold.pkl")
print("Saved both .pkl files")