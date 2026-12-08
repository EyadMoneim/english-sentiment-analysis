# Dataset Directory

This folder holds local copies of the **IMDB Movie Reviews** dataset (50,000 English reviews).
Large dataset files inside `raw/` and `processed/` are ignored by `.gitignore` and must **not** be committed to Git.

## Expected Schema
- Input column: `review` (string)
- Target column: `sentiment` (`positive` or `negative`)

## Subdirectories
- `raw/` — Original unsplit IMDB dataset file(s).
- `processed/` — Single shared stratified split (`train.csv`, `val.csv`, `test.csv` or `.parquet`) produced by `notebooks/shared/02_shared_data_split.ipynb`.

## Label Mapping Standard
All models must map classes consistently:
- `negative` -> `0`
- `positive` -> `1`
