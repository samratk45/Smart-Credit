# Smart-Credit

Will this loan be repaid? Smart-Credit is a small web app that tries to answer that. You enter a few details about the applicant and the loan, and it estimates the chance of default.

I built it to take a machine learning project beyond the notebook: train a model, serve it through an API and put a usable page in front of it.

## What it does
- Estimates the probability of default and labels it **High Risk** or **Low Risk**
- Keeps your recent checks in the browser, with CSV download
- Works in light or dark mode, and on phones

## The model
I started with logistic regression as a baseline, then moved to **XGBoost**, tuned with randomized search. The probabilities are calibrated, so they are easier to read as real chances.

On 6,305 applications the model hadn't trained on:

| Recall | Precision | F1 | Accuracy |
|---|---|---|---|
| 0.87 | 0.68 | 0.77 | 0.89 |

In plain words, it catches 87 out of 100 defaulters. When it flags someone, it's right about 68% of the time.

## Why the cut-off is so low
Anyone with more than about a 15% chance of default is flagged. That was a deliberate choice: I assumed that lending to someone who won't repay costs more than double-checking a good applicant. I picked the cut-off using the F2 score on training data only.

## Run it yourself
You'll need Python 3.12.

```bash
git clone https://github.com/samratk45/smart-credit.git
cd smart-credit
python -m venv venv
venv\Scripts\activate        # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
python train.py              # creates the model files
python -m uvicorn main:app --reload
```

Then open http://127.0.0.1:8000. The API docs are at `/docs`.

## What's inside
- `Credit_Risk.ipynb`: exploration, experiments and SHAP plots
- `train.py`: trains and saves the final model
- `main.py`: the FastAPI backend
- `static/`: the web page
- `credit_risk_dataset.csv`: the data

## Built with
Python, pandas, scikit-learn, XGBoost, SHAP, FastAPI, HTML, CSS and JavaScript.

## A fair warning
This is a learning project. It hasn't been checked for bias or validated for real lending, so please don't use it to decide anyone's loan.
