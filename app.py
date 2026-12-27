import os, json, requests
from flask import Flask, render_template, request, jsonify, send_from_directory
from dotenv import load_dotenv
load_dotenv()
app=Flask(__name__)
@app.route('/')
def home(): return render_template('index.html')
@app.route('/sw.js')
def sw(): return send_from_directory('static','sw.js')
@app.route('/api/weather')
def weather():
 try:
  lat=float(request.args['lat']); lon=float(request.args['lon'])
  r=requests.get('https://api.open-meteo.com/v1/forecast',params={'latitude':lat,'longitude':lon,'current':'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code','daily':'precipitation_probability_max,temperature_2m_max,temperature_2m_min,sunrise,sunset,weather_code','timezone':'Asia/Kolkata','forecast_days':5},timeout=12); r.raise_for_status(); return jsonify(r.json())
 except Exception: return jsonify(error='Weather unavailable'),503
@app.route('/api/market')
def market():
 import csv
 with open(os.path.join(app.root_path,'data','market_prices.csv'),encoding='utf-8-sig') as f:
  rows=[dict(zip(['state','district','market','commodity','variety','grade','arrival_date','min_price','max_price','modal_price'],r.values())) for r in csv.DictReader(f) if r['State']=='Maharashtra']
 crop=request.args.get('crop',''); district=request.args.get('district','')
 return jsonify(source='Government CSV',records=[r for r in rows if (not crop or r['commodity'].lower()==crop.lower()) and (not district or r['district']==district)])
@app.post('/api/ai')
def ai():
 key=os.getenv('GEMINI_API_KEY'); model=os.getenv('GEMINI_MODEL')
 if not key or not model: return jsonify(error='Configure GEMINI_API_KEY and GEMINI_MODEL in .env'),503
 try:
  d=request.get_json(); parts=[{'text':'You are a cautious agricultural assistant for Maharashtra. Reply in '+str(d.get('lang','English'))+'. Give practical general guidance, uncertainty and recommend local agricultural experts. Never invent market rates or prescribe pesticide doses. '+str(d.get('question',''))[:3000]}]
  if d.get('image'):
   mime,encoded=d['image'].split(',',1); parts.append({'inline_data':{'mime_type':mime.split(':')[1].split(';')[0],'data':encoded}})
  r=requests.post('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',headers={'x-goog-api-key':key},json={'contents':[{'parts':parts}]},timeout=75); r.raise_for_status(); return jsonify(answer='\n'.join(p.get('text','') for p in r.json()['candidates'][0]['content']['parts']))
 except Exception: return jsonify(error='AI service unavailable; consult a local agricultural expert'),503
app.config['MAX_CONTENT_LENGTH']=8*1024*1024
if __name__=='__main__': app.run(port=5000)
