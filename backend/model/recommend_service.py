from flask import Flask, request, jsonify
import joblib
import pandas as pd
import os

app = Flask(__name__)

# Global variables for loaded data
df = None
preprocessor = None
knn = None

def load_data():
    global df, preprocessor, knn
    print("Loading dataset...")
    df = pd.read_csv(os.path.join(os.path.dirname(__file__), '..', 'Complete_Dataset.csv'))
    print(f"Dataset loaded with {len(df)} rows.")

    print("Loading preprocessor...")
    preprocessor = joblib.load(os.path.join(os.path.dirname(__file__),"..","..","Model Creation","Model", 'preprocessor.pkl'))
    
    print("Fitting preprocessor inside Flask (temporary)...")
    # df = pd.read_csv(os.path.join(os.path.dirname(__file__), '..', 'Complete_Dataset.csv'))
    preprocessor.fit(df)
    print("Preprocessor loaded and fitted.")
    
    print("Preprocessor loaded.")

    print("Loading KNN model...")
    knn = joblib.load(os.path.join(os.path.dirname(__file__), 'music_recommendation_model_1.pkl'))
    print("KNN model loaded.")

@app.route('/recommend', methods=['POST'])
def recommend():
    print("Hellow this is from deven")
    
    data = request.get_json()
    song_name = data.get('song', 'Ooo')
    top_n = data.get('n', 5)

    if df is None or preprocessor is None or knn is None:
        return jsonify({"success": False, "error": "Model not loaded"})

    if song_name not in df['song'].values:
        return jsonify({"success": False, "error": f"Song '{song_name}' not found."})

    idx = df[df['song'] == song_name].index[0]
    song_row = df.iloc[[idx]]
    song_vector = preprocessor.transform(song_row)

    distances, indices = knn.kneighbors(song_vector, n_neighbors=top_n+1)

    recs = df.iloc[indices[0][1:]][['song', 'Artist(s)', 'Genre','image_url']].copy()
    recs['similarity'] = 1 - distances[0][1:]

    songs = []
    for _, row in recs.iterrows():
        song_info = {
            "title": row['song'],
            "artist": row['Artist(s)'],
            "genre": row['Genre'],
            "similarity": float(row['similarity']),
            "albumArt": row.get("image_url", "images/cover.png")
        }
        songs.append(song_info)

    return jsonify({"success": True, "songs": songs})

if __name__ == '__main__':
    load_data()
    app.run(port=5001, debug=True)