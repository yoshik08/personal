const at = 'https://github.com/yoshik08/ml-skill/blob/main/';
const titanic = 'titanic-survival-full-logistic-regression-pipeline';

export default (k) => [
  k.text('Eleven projects, one folder each', [
    'Every folder has its data, one script, the files the script wrote and a README.',
    '<ul><li>Titanic: exploring the table and mapping the lifecycle</li><li>Titanic: preprocessing pipeline and cleaned data set</li><li>Titanic: logistic regression, end to end</li><li>Adult income: feature engineering</li><li>Auto MPG: linear regression, scaling and encoding</li><li>California housing: regularisation</li><li>Diabetes severity: multinomial logistic regression</li><li>Heart disease: decision tree</li><li>Heart disease: random forest</li><li>Heart disease: boosting and what the model looks at</li><li>Wine quality: tree against forest</li></ul>',
  ]),
  k.row([
    ['roc', 'ROC curve of the Titanic logistic regression', 'Titanic. Area under the curve 0.85.'],
    ['forest', 'Feature importance of the random forest on heart disease data', 'Heart disease. What the forest leans on.'],
    ['housing', 'Predicted against actual house values', 'California housing. Predicted against actual.'],
  ]),
  k.code({ file: titanic + '/code/logistic_regression.py', href: at + titanic + '/code/logistic_regression.py', lang: 'python', note: 'Filling gaps, scaling and encoding sit inside the <b>pipeline</b>, so they are fitted on the training rows only and the test rows stay unseen.', src: `
model = Pipeline([
    ("engineer", FunctionTransformer(add_family, validate=False)),
    ("cols", ColumnTransformer([
        ("num", Pipeline([("impute", SimpleImputer(strategy="median")),
                          ("scale", StandardScaler())]), num_features),
        ("cat", Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                          ("onehot", OneHotEncoder(handle_unknown="ignore"))]),
         cat_features),
    ])),
    ("clf", LogisticRegression(max_iter=1000, random_state=42)),
])` }),
  k.text('SHAP did not install', 'The boosting project was meant to explain its model with SHAP. The disk filled up during the install, so it uses permutation importance instead: shuffle one column and see how much the score drops. The README says so.'),
];
