
const $ = id => document.getElementById(id);

const L = (a,b,c) =>
    [a,b,c][['en','mr','hi'].indexOf($('lang').value)];

const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
}[c]));

const money = n => '₹' + Number(n).toLocaleString('en-IN',{
    maximumFractionDigits:2
});

const names = () => [
    L('Home','मुख्यपृष्ठ','मुख्यपृष्ठ'),
    L('Crop advisor','पीक सल्ला','फसल सलाह'),
    L('Market & mandi','बाजारभाव','मंडी भाव'),
    L('Weather','हवामान','मौसम'),
    L('Profit calculator','नफा गणना','लाभ गणना'),
    L('AI assistant','AI सहाय्यक','AI सहायक'),
    L('Crop doctor','पीक डॉक्टर','फसल डॉक्टर'),
    L('Schemes','योजना','योजनाएं'),
    L('Crop calendar','पीक दिनदर्शिका','फसल कैलेंडर')
];

let page = 0;
let rows = [];
let history = JSON.parse(localStorage.getItem('mati-history') || '[]');
let events = JSON.parse(localStorage.getItem('mati-events') || '[]');
let month = new Date();
let selected = new Date().toISOString().slice(0,10);

const districts = {
    Raigad:[18.65,73.1],
    Pune:[18.52,73.86],
    Nashik:[19.99,73.79],
    Nagpur:[21.15,79.09],
    Satara:[17.68,74.02],
    Solapur:[17.66,75.9],
    Kolhapur:[16.7,74.24],
    Ratnagiri:[16.99,73.31],
    Thane:[19.22,72.98],
    Amravati:[20.93,77.75]
};

const cropNames = {
    Onion:['कांदा','प्याज'],
    Rice:['भात','धान'],
    Soybean:['सोयाबीन','सोयाबीन'],
    Wheat:['गहू','गेहूं'],
    Tomato:['टोमॅटो','टमाटर'],
    Cotton:['कापूस','कपास'],
    Jowar:['ज्वारी','ज्वार'],
    Chickpea:['हरभरा','चना'],
    Groundnut:['भुईमूग','मूंगफली']
};

const cropLabel = x =>
    cropNames[x] ? L(x,...cropNames[x]) : x;

const crops = () => [
    ...new Set([
        ...Object.keys(cropNames),
        ...rows.map(r=>r.commodity)
    ])
].sort();

const opts = (a,fn=x=>x) => a.map(x=>
    `<option value="${esc(x)}">${esc(fn(x))}</option>`
).join('');

const sel = (id,label,a,fn) =>
    `<label>${label}
    <select id="${id}">${opts(a,fn)}</select>
    </label>`;

const inp = (id,label,value='',hint='',type='number') =>
    `<label>${label}
    <input id="${id}" type="${type}"
    value="${esc(value)}"
    ${type==='number'?'min="0"':''}>
    <small>${hint}</small></label>`;

// Corrected button generation
const btn = (text,fn) =>
    `<button onclick="${esc(fn)}">${text}</button>`;

const out = () => '<div id="result" class="result"></div>';

const val = id => $(id).value;

const showResult = t => $('result').textContent = t;

const api = async (url,options) => {
    let r = await fetch(url,options);
    let d = await r.json();

    if(!r.ok)
        throw Error(d.error || 'Unavailable');

    return d;
};

async function loadRows(){
    try{
        rows = (await api('/api/market?crop=')).records;

        localStorage.setItem(
            'mati-market',
            JSON.stringify(rows)
        );
    }
    catch(e){
        rows = JSON.parse(
            localStorage.getItem('mati-market') || '[]'
        );
    }
}

function render(){

    speechSynthesis.cancel();

    document.documentElement.lang = val('lang');

    $('nav').innerHTML = names().map(
        (n,i)=>btn(n,`go(${i})`)
    ).join('');

    $('hero').innerHTML = `
        <small>MATIMANTRA</small>
        <h1>${L(
            'Smart farming. Stronger farmers.',
            'मातीची जाण, समृद्ध शेतीची वाट.',
            'सही खेती, समृद्ध किसान।'
        )}</h1>`;

    $('read').textContent = L(
        'Read this page',
        'हे पान ऐका',
        'यह पृष्ठ सुनें'
    );

    $('status').textContent = navigator.onLine ? '' : L(
        'Offline: saved data only',
        'ऑफलाइन: जतन केलेली माहिती',
        'ऑफलाइन: सहेजी जानकारी'
    );

    let h = `<h2>${names()[page]}</h2>`;

    const district = () => sel(
        'district',
        L('District','जिल्हा','जिला'),
        Object.keys(districts)
    );

    const crop = () => sel(
        'crop',
        L('Crop','पीक','फसल'),
        crops(),
        cropLabel
    );

    // HOME

    if(page===0){
        h += `<div class="tiles">${
            names().slice(1).map(
                (n,i)=>btn(n,`go(${i+1})`)
            ).join('')
        }</div>`;
    }

    // CROP ADVISOR

    if(page===1){

        h += district()

        + sel(
            'season',
            L('Season','हंगाम','मौसम'),
            ['Kharif','Rabi','Summer'],
            x=>({
                Kharif:L('Kharif','खरीप','खरीफ'),
                Rabi:L('Rabi','रब्बी','रबी'),
                Summer:L('Summer','उन्हाळी','गर्मी')
            }[x])
        )

        + sel(
            'soil',
            L('Soil','माती','मिट्टी'),
            ['Black','Laterite','Alluvial','Sandy','Unknown'],
            x=>({
                Black:L(x,'काळी','काली'),
                Laterite:L(x,'जांभी','लाल लेटराइट'),
                Alluvial:L(x,'गाळाची','जलोढ़'),
                Sandy:L(x,'वालुकामय','रेतीली'),
                Unknown:L(x,'माहित नाही','पता नहीं')
            }[x])
        )

        + sel(
            'water',
            L('Water','पाणी','पानी'),
            ['High','Medium','Low'],
            x=>({
                High:L(x,'भरपूर','भरपूर'),
                Medium:L(x,'मध्यम','मध्यम'),
                Low:L(x,'कमी','कम')
            }[x])
        )

        + sel(
            'drain',
            L('Drainage','निचरा','जल निकासी'),
            ['Good','Poor','Unknown'],
            x=>({
                Good:L(x,'चांगला','अच्छा'),
                Poor:L(x,'पाणी साचते','पानी जमा होता है'),
                Unknown:L(x,'माहित नाही','पता नहीं')
            }[x])
        )

        + inp(
            'area',
            L('Area (acres)','क्षेत्र (एकर)','क्षेत्र (एकड़)'),
            2
        )

        + btn(
            L(
                'Get AI recommendations',
                'AI पीक सल्ला मिळवा',
                'AI सलाह प्राप्त करें'
            ),
            'recommend()'
        )

        + out();
    }

    // MARKET AND MANDI

    if(page===2){

        h += crop()

        + btn(
            L(
                'Fetch latest available rates',
                'उपलब्ध बाजारभाव मिळवा',
                'उपलब्ध भाव देखें'
            ),
            'market()'
        )

        + '<div id="marketTable"></div>'

        + '<h3>' + L(
            'Saved observations',
            'जतन केलेले बाजारभाव',
            'सहेजे गए भाव'
        ) + '</h3>'

        + '<div id="history"></div>'

        + '<h3>' + L(
            'Compare three markets',
            'तीन बाजारांची तुलना',
            'तीन मंडियों की तुलना'
        ) + '</h3>'

        + '<div id="compareForm"></div>'

        + out();
    }

    // WEATHER

    if(page===3){

        h += district()

        + btn(
            L(
                'Get forecast',
                'हवामान अंदाज',
                'मौसम पूर्वानुमान'
            ),
            'weather()'
        )

        + out();
    }

    // PROFIT CALCULATOR

    if(page===4){

        h += `<p>${L(
            'Estimate money left after all farming and selling costs.',
            'पीक विक्रीतून सर्व खर्च वजा केल्यावर उरलेली रक्कम.',
            'फसल बेचने के बाद सभी खर्च घटाकर बची रकम।'
        )}</p>`

        + crop()

        + inp(
            'qty',
            L(
                'Total harvested quantity',
                'एकूण उत्पादन',
                'कुल उपज'
            ),
            10
        )

        + sel(
            'unit',
            L('Unit','एकक','इकाई'),
            ['quintal','kg'],
            x=>x==='kg'
                ? L('kg','किलो','किलो')
                : L('quintal','क्विंटल','क्विंटल')
        )

        + inp(
            'price',
            L(
                'Selling price per 100 kg (₹)',
                '१०० किलोचा विक्री दर (₹)',
                '100 किलो का बिक्री भाव (₹)'
            ),
            '',
            L(
                '1 quintal = 100 kg. Use market modal price as an estimate.',
                '१ क्विंटल = १०० किलो. बाजारातील प्रचलित दर वापरा.',
                '1 क्विंटल = 100 किलो। मंडी का प्रचलित भाव लें।'
            )
        )

        + inp(
            'cost',
            L(
                'Total cultivation and selling costs (₹)',
                'एकूण शेती व विक्री खर्च (₹)',
                'कुल खेती और बिक्री खर्च (₹)'
            ),
            ''
        )

        + btn(
            L('Calculate','गणना करा','गणना करें'),
            'profit()'
        )

        + out();
    }

    // AI ASSISTANT

    if(page===5){

        h += `<textarea id="question"
            placeholder="${L(
                'Ask a farming question',
                'शेतीविषयी प्रश्न विचारा',
                'खेती का सवाल पूछें'
            )}"></textarea>`

        + btn(
            '🎙 '+L('Speak','बोला','बोलें'),
            'voice()'
        )

        + btn(
            L('Ask AI','AI ला विचारा','AI से पूछें'),
            'ask(val("question"))'
        )

        + out();
    }

    // CROP DOCTOR

    if(page===6){

        h += crop()

        + inp(
            'age',
            L(
                'Plant age (days)',
                'पिकाचे वय (दिवस)',
                'फसल की उम्र (दिन)'
            )
        )

        + inp(
            'symptoms',
            L(
                'Symptoms and duration',
                'लक्षणे व कालावधी',
                'लक्षण और अवधि'
            ),
            '',
            '',
            'text'
        )

        + `<input id="photo" type="file"
            accept="image/*" onchange="preview()">

            <img id="preview" style="max-width:220px">`

        + btn(
            L('Analyze photo','फोटो तपासा','फोटो जांचें'),
            'doctor()'
        )

        + out();
    }

    if(page===7)
        h += schemes();

    if(page===8)
        h += calendar();

    $('page').innerHTML = h;

    if(page===2){
        $('history').innerHTML = table(history);
        market(false);
    }
}

function go(i){
    page = i;
    render();
}

$('lang').onchange = render;

// GEMINI AI

async function ask(question,image){

    if(!question.trim())
        return;

    let target = $('result');

    target.textContent = L(
        'Processing…',
        'तपासत आहे…',
        'जांच जारी…'
    );

    try{

        let d = await api('/api/ai',{
            method:'POST',

            headers:{
                'Content-Type':'application/json'
            },

            body:JSON.stringify({
                lang:L('English','Marathi','Hindi'),
                question,
                image
            })
        });

        target.innerHTML = esc(d.answer)
            .replace(/^#{1,4} (.+)$/gm,'<h3>$1</h3>')
            .replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>');

    }
    catch(e){

        target.textContent = L(
            'AI unavailable. Try again online.',
            'AI उपलब्ध नाही. पुन्हा प्रयत्न करा.',
            'AI उपलब्ध नहीं। फिर प्रयास करें।'
        );
    }
}

// AI CROP RECOMMENDATIONS

function recommend(){

    ask(`
        Date ${new Date().toLocaleDateString('en-IN')};
        Maharashtra district ${val('district')};
        Intended season ${val('season')};
        Soil ${val('soil')};
        Water ${val('water')};
        Drainage ${val('drain')};
        Acres ${val('area')}.

        Give 3 ranked suitable crops.
        Distinguish current season from selected season.
        Explain local climate.
        Suggest seed varieties with uncertainty.
        Explain sowing.
        Provide soil test based fertilizer guidance.
        Explain irrigation timing and amount conditional
        on soil and rainfall.
        Explain harvest, risks and unsuitable crops.
        Use simple language and headings.
        Do not invent prices or exact fertilizer doses.
    `);
}

// MARKET TABLE

function table(a){

    return `<div class="scroll">
    <table>
    <thead>
    <tr>${[
        L('Date','दिनांक','तारीख'),
        L('Crop','पीक','फसल'),
        L('Market','बाजार','मंडी'),
        L('Variety','जात','किस्म'),
        L('Grade','प्रत','श्रेणी'),
        L('Min ₹/q','किमान ₹/क्विंटल','न्यूनतम ₹/क्विंटल'),
        L('Modal ₹/q','प्रचलित ₹/क्विंटल','प्रचलित ₹/क्विंटल'),
        L('Max ₹/q','कमाल ₹/क्विंटल','अधिकतम ₹/क्विंटल')
    ].map(x=>`<th>${x}</th>`).join('')}</tr>
    </thead>

    <tbody>${a.map(r=>`<tr>${[
        r.arrival_date,
        cropLabel(r.commodity),
        r.market,
        r.variety,
        r.grade,
        r.min_price,
        r.modal_price,
        r.max_price
    ].map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`
    ).join('')}</tbody>
    </table></div>`;
}

let filtered = [];

function market(save=true){

    filtered = rows.filter(
        r=>r.commodity===val('crop')
    );

    $('marketTable').innerHTML = `<p>${L(
        'Government CSV — dated rates, not live.',
        'शासकीय CSV — दिनांकित दर, थेट नाहीत.',
        'सरकारी CSV — तारीख वाले भाव, लाइव नहीं।'
    )}</p>` + table(filtered);

    if(save){

        history = [
            ...new Map(
                [...history,...filtered].map(
                    r=>[JSON.stringify(r),r]
                )
            ).values()
        ].slice(-500);

        localStorage.setItem(
            'mati-history',
            JSON.stringify(history)
        );

        $('history').innerHTML = table(history);
    }

    $('compareForm').innerHTML =

        inp(
            'place',
            L('Your location','तुमचे ठिकाण','आपका स्थान'),
            '',
            '',
            'text'
        )

        + sel(
            'variety',
            L('Variety','जात','किस्म'),
            [...new Set(filtered.map(r=>r.variety))]
        )

        + inp(
            'qty',
            L(
                'Quantity (quintals)',
                'प्रमाण (क्विंटल)',
                'मात्रा (क्विंटल)'
            ),
            10
        )

        + '<div id="markets"></div>'

        + btn(
            L(
                'Compare net revenue',
                'निव्वळ उत्पन्न तुलना',
                'शुद्ध आय तुलना'
            ),
            'compare()'
        );

    $('variety').onchange = marketChoices;

    marketChoices();
}

let choices = [];

function marketChoices(){

    choices = filtered.filter(
        r=>r.variety===val('variety')
    );

    $('markets').innerHTML = [0,1,2].map(i=>

        sel(
            'm'+i,
            L('Market','बाजार','मंडी')+' '+(i+1),
            ['',...choices.map((_,j)=>String(j))],
            x=>x===''
                ? '—'
                : `${choices[x].market} | ${choices[x].grade} | ${money(choices[x].modal_price)}/q`
        )

        + inp(
            't'+i,
            L(
                'Total transport cost (₹)',
                'एकूण वाहतूक खर्च (₹)',
                'कुल परिवहन खर्च (₹)'
            ),
            0
        )

    ).join('');
}

function compare(){

    let q = Number(val('qty'));
    let a = [];

    for(let i=0;i<3;i++){

        let k = val('m'+i);
        let t = Number(val('t'+i));

        if(k!=='' && q>0 && t>=0){

            let r = choices[k];

            a.push({
                r,
                n:q*Number(r.modal_price)-t
            });
        }
    }

    if(
        a.length<2 ||
        new Set(a.map(x=>x.r.grade)).size>1 ||
        new Set(a.map(x=>x.r.market)).size!==a.length
    ){

        return showResult(L(
            'Select distinct markets with the same grade and valid quantity.',
            'समान प्रतीचे वेगवेगळे बाजार व योग्य प्रमाण निवडा.',
            'समान श्रेणी की अलग मंडियां और सही मात्रा चुनें।'
        ));
    }

    a.sort((x,y)=>y.n-x.n);

    showResult(

        L(
            'Estimated net revenue after transport (not profit)',
            'वाहतूक वजा करून अंदाजित उत्पन्न (नफा नाही)',
            'परिवहन घटाकर अनुमानित आय (लाभ नहीं)'
        )

        + '\n'

        + a.map(
            x=>x.r.market+' — '+money(x.n)
        ).join('\n')
    );
}

// PROFIT CALCULATION

function profit(){

    let q = Number(val('qty')) /
        (val('unit')==='kg'?100:1);

    let p = Number(val('price'));
    let c = Number(val('cost'));

    if(['qty','price','cost'].some(
        x=>val(x)==='' || Number(val(x))<0
    )){

        return showResult(L(
            'Enter valid values',
            'योग्य रक्कम भरा',
            'सही राशि भरें'
        ));
    }

    showResult(

        L('Total revenue','एकूण उत्पन्न','कुल आय')

        + ': '+money(q*p)

        + '\n'

        + L(
            'Estimated profit',
            'अंदाजित नफा',
            'अनुमानित लाभ'
        )

        + ': '+money(q*p-c)
    );
}

// WEATHER API

async function weather(){

    let target = $('result');
    let district = val('district');

    let [lat,lon] = districts[district];

    try{

        let d = await api(
            `/api/weather?lat=${lat}&lon=${lon}`
        );

        localStorage.setItem(
            'mati-weather-'+district,
            JSON.stringify(d)
        );

        displayWeather(d,target,false);

    }
    catch(e){

        let s = localStorage.getItem(
            'mati-weather-'+district
        );

        if(s)
            displayWeather(JSON.parse(s),target,true);

        else
            target.textContent = L(
                'Weather unavailable',
                'हवामान उपलब्ध नाही',
                'मौसम उपलब्ध नहीं'
            );
    }
}

function displayWeather(d,t,cached){

    let c = d.current;
    let f = d.daily;

    t.innerHTML = `

    <p>${cached
        ? L(
            'Cached forecast',
            'जतन केलेला अंदाज',
            'सहेजा पूर्वानुमान'
        )
        : esc(c.time)
    }</p>

    <div class="tiles">

        <div>🌡️
            <h2>${c.temperature_2m}°C</h2>
        </div>

        <div>💧 ${L('Humidity','आर्द्रता','नमी')}
            <h2>${c.relative_humidity_2m}%</h2>
        </div>

        <div>💨 ${L('Wind','वारा','हवा')}
            <h2>${c.wind_speed_10m} km/h</h2>
        </div>

    </div>

    <div class="tiles">

        ${f.time.map((x,i)=>`
            <div>
                ${x}
                <h3>
                    ${f.temperature_2m_max[i]}° /
                    ${f.temperature_2m_min[i]}°
                </h3>
                🌧 ${f.precipitation_probability_max[i]}%
            </div>
        `).join('')}

    </div>

    <p>${f.precipitation_probability_max[0]>=60

        ? L(
            'Rain possible: check conditions before spraying and prevent waterlogging.',
            'पावसाची शक्यता: फवारणीपूर्वी हवामान तपासा, पाणी साचू देऊ नका.',
            'बारिश संभव: छिड़काव से पहले मौसम देखें, जलभराव रोकें।'
        )

        : L(
            'Check soil moisture before irrigation.',
            'सिंचनापूर्वी मातीतील ओलावा तपासा.',
            'सिंचाई से पहले मिट्टी की नमी जांचें।'
        )

    }</p>`;
}

// CROP DOCTOR

function preview(){

    let f = $('photo').files[0];

    if(f)
        $('preview').src = URL.createObjectURL(f);
}

async function doctor(){

    let f = $('photo').files[0];

    if(!f || f.size>5e6){

        return showResult(L(
            'Choose a photo under 5 MB',
            '५ MB पेक्षा लहान फोटो निवडा',
            '5 MB से छोटी फोटो चुनें'
        ));
    }

    let image = await new Promise((ok,no)=>{

        let r = new FileReader();

        r.onload = ()=>ok(r.result);
        r.onerror = no;

        r.readAsDataURL(f);
    });

    ask(`
        Crop ${val('crop')};
        Age ${val('age')} days;
        Symptoms ${val('symptoms')}.

        Provide structured report:
        Visible symptoms,
        likely diseases and alternatives,
        uncertainty,
        immediate safe actions,
        prevention,
        when to consult KVK.

        Do not invent confidence or prescribe pesticide doses.
    `,image);
}

// VOICE INPUT

function voice(){

    let R = window.SpeechRecognition ||
            window.webkitSpeechRecognition;

    if(!R){

        return showResult(L(
            'Voice unsupported',
            'आवाज सुविधा उपलब्ध नाही',
            'आवाज सुविधा उपलब्ध नहीं'
        ));
    }

    let r = new R();

    r.lang = L('en-IN','mr-IN','hi-IN');

    r.onresult = e=>{

        $('question').value =
            e.results[0][0].transcript;

        ask(val('question'));
    };

    r.onerror = ()=>showResult(L(
        'Microphone unavailable',
        'मायक्रोफोन उपलब्ध नाही',
        'माइक्रोफोन उपलब्ध नहीं'
    ));

    r.start();
}

// GOVERNMENT SCHEMES

function schemes(){

    return [

        [
            'PM-KISAN',
            'https://pmkisan.gov.in/',
            L(
                'Income support for eligible farmer families. Open New Farmer Registration, check eligibility and complete e-KYC on the official portal.',
                'पात्र शेतकरी कुटुंबांना आर्थिक मदत. अधिकृत संकेतस्थळावर नवीन शेतकरी नोंदणी व ई-केवायसी करा.',
                'पात्र किसान परिवारों को आर्थिक सहायता। आधिकारिक पोर्टल पर नया पंजीकरण और ई-केवाईसी करें।'
            )
        ],

        [
            'PMFBY',
            'https://pmfby.gov.in/',
            L(
                'Crop insurance. Check notified crops, dates and application options.',
                'पीक विमा. अधिसूचित पिके, तारखा व अर्ज तपासा.',
                'फसल बीमा। अधिसूचित फसलें, तारीखें और आवेदन देखें।'
            )
        ],

        [
            'MahaDBT',
            'https://mahadbt.maharashtra.gov.in/',
            L(
                'Maharashtra agricultural benefits. Check eligibility and documents on the portal.',
                'महाराष्ट्र कृषी लाभ. पात्रता व कागदपत्रे पोर्टलवर तपासा.',
                'महाराष्ट्र कृषि लाभ। पात्रता और दस्तावेज पोर्टल पर देखें।'
            )
        ]

    ].map(([n,u,t])=>`

        <article class="result">

            <h3>🏛️ ${n}</h3>

            <p>${t}</p>

            <a href="${u}" target="_blank" rel="noopener">
                ${L(
                    'Official website',
                    'अधिकृत संकेतस्थळ',
                    'आधिकारिक वेबसाइट'
                )}
            </a>

        </article>

    `).join('');
}

// CROP CALENDAR

const activities = () => [

    L('Sowing','पेरणी','बुवाई'),
    L('Watering','पाणी देणे','सिंचाई'),
    L('Fertilizer','खत देणे','खाद देना'),
    L('Weeding','तण काढणे','निराई'),
    L('Harvest','कापणी','कटाई'),
    L('Selling','विक्री','बिक्री')

];

function calendar(){

    let y = month.getFullYear();
    let m = month.getMonth();

    let n = new Date(y,m+1,0).getDate();

    let first = new Date(y,m,1).getDay();

    return `

    <div class="calhead">

        ${btn('‹','shift(-1)')}

        <h3>${month.toLocaleDateString(
            L('en-IN','mr-IN','hi-IN'),
            {month:'long',year:'numeric'}
        )}</h3>

        ${btn('›','shift(1)')}

    </div>

    <div class="calendar">

        ${Array.from({length:7},(_,i)=>
            `<strong>${new Date(2026,0,4+i)
                .toLocaleDateString(
                    L('en-IN','mr-IN','hi-IN'),
                    {weekday:'short'}
                )
            }</strong>`
        ).join('')}

        ${'<span></span>'.repeat(first)}

        ${Array.from({length:n},(_,i)=>{

            let date = `${y}-${String(m+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`;

            return btn(
                (i+1)+(events.some(
                    e=>e.date===date
                )?' •':''),
                `pick('${date}')`
            );

        }).join('')}

    </div>

    <h3>${selected}</h3>`

    + sel(
        'crop',
        L('Crop','पीक','फसल'),
        crops(),
        cropLabel
    )

    + sel(
        'activity',
        L('Activity','काम','कार्य'),
        activities().map((_,i)=>String(i)),
        x=>activities()[x]
    )

    + inp(
        'note',
        L('Note','नोंद','नोट'),
        '',
        '',
        'text'
    )

    + btn(
        L('Save note','नोंद जतन करा','नोट सहेजें'),
        'saveEvent()'
    )

    + events.map((e,i)=>

        e.date===selected

        ? `<div class="result">

            ${esc(cropLabel(e.crop))}

            — ${activities()[e.activity]}

            — ${esc(e.note)}

            ${btn('×',`deleteEvent(${i})`)}

        </div>`

        : ''

    ).join('');
}

function shift(n){

    month = new Date(
        month.getFullYear(),
        month.getMonth()+n,
        1
    );

    selected = `${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-01`;

    render();
}

function pick(d){

    selected = d;
    render();
}

function saveEvent(){

    events.push({

        date:selected,
        crop:val('crop'),
        activity:val('activity'),
        note:val('note')

    });

    localStorage.setItem(
        'mati-events',
        JSON.stringify(events)
    );

    render();
}

function deleteEvent(i){

    events.splice(i,1);

    localStorage.setItem(
        'mati-events',
        JSON.stringify(events)
    );

    render();
}

// TEXT TO SPEECH

function voices(){

    let v = speechSynthesis.getVoices();

    $('voices').innerHTML = opts(
        v.map(x=>x.name)
    );

    let match = v.find(
        x=>x.lang.toLowerCase()===
        L('en-in','mr-in','hi-in')
    );

    if(match)
        $('voices').value = match.name;
}

speechSynthesis.onvoiceschanged = voices;

$('read').onclick = ()=>{

    speechSynthesis.cancel();

    let u = new SpeechSynthesisUtterance(
        $('page').innerText
    );

    u.lang = L('en-IN','mr-IN','hi-IN');

    let v = speechSynthesis.getVoices().find(

        x=>x.name===val('voices') &&
        x.lang.startsWith(u.lang.slice(0,2))

    );

    if(v)
        u.voice = v;

    u.rate = Number(val('speed'));

    speechSynthesis.speak(u);
};

$('pause').onclick = ()=>
    speechSynthesis.paused
        ? speechSynthesis.resume()
        : speechSynthesis.pause();

$('stop').onclick = ()=>
    speechSynthesis.cancel();

// INITIALIZE WEBSITE

loadRows().then(()=>{

    render();
    voices();

});

// OFFLINE SERVICE WORKER

if('serviceWorker' in navigator){

    navigator.serviceWorker.register('/sw.js');

}
