/**
 * Vox Connect — Fully Fixed app.js
 * Fixes: login/signup buttons, meeting captions, Let's Talk syntax error,
 *        translation history page, chat translation, database saves
 */

// =============================================================================
// LANGUAGES
// =============================================================================
const LANGUAGES = [
    {code:'en',name:'English',native:'English'},{code:'es',name:'Spanish',native:'Español'},
    {code:'fr',name:'French',native:'Français'},{code:'de',name:'German',native:'Deutsch'},
    {code:'it',name:'Italian',native:'Italiano'},{code:'pt',name:'Portuguese',native:'Português'},
    {code:'ru',name:'Russian',native:'Русский'},{code:'ja',name:'Japanese',native:'日本語'},
    {code:'ko',name:'Korean',native:'한국어'},{code:'zh',name:'Chinese (Simplified)',native:'简体中文'},
    {code:'zh-TW',name:'Chinese (Traditional)',native:'繁體中文'},{code:'ar',name:'Arabic',native:'العربية'},
    {code:'hi',name:'Hindi',native:'हिन्दी'},{code:'bn',name:'Bengali',native:'বাংলা'},
    {code:'te',name:'Telugu',native:'తెలుగు'},{code:'ta',name:'Tamil',native:'தமிழ்'},
    {code:'mr',name:'Marathi',native:'मराठी'},{code:'gu',name:'Gujarati',native:'ગુજરાતી'},
    {code:'kn',name:'Kannada',native:'ಕನ್ನಡ'},{code:'ml',name:'Malayalam',native:'മലയാളം'},
    {code:'pa',name:'Punjabi',native:'ਪੰਜਾਬੀ'},{code:'ur',name:'Urdu',native:'اردو'},
    {code:'th',name:'Thai',native:'ไทย'},{code:'vi',name:'Vietnamese',native:'Tiếng Việt'},
    {code:'id',name:'Indonesian',native:'Bahasa Indonesia'},{code:'ms',name:'Malay',native:'Bahasa Melayu'},
    {code:'fil',name:'Filipino',native:'Filipino'},{code:'tr',name:'Turkish',native:'Türkçe'},
    {code:'pl',name:'Polish',native:'Polski'},{code:'uk',name:'Ukrainian',native:'Українська'},
    {code:'nl',name:'Dutch',native:'Nederlands'},{code:'el',name:'Greek',native:'Ελληνικά'},
    {code:'he',name:'Hebrew',native:'עברית'},{code:'sv',name:'Swedish',native:'Svenska'},
    {code:'da',name:'Danish',native:'Dansk'},{code:'no',name:'Norwegian',native:'Norsk'},
    {code:'fi',name:'Finnish',native:'Suomi'},{code:'cs',name:'Czech',native:'Čeština'},
    {code:'hu',name:'Hungarian',native:'Magyar'},{code:'ro',name:'Romanian',native:'Română'},
    {code:'bg',name:'Bulgarian',native:'Български'},{code:'hr',name:'Croatian',native:'Hrvatski'},
    {code:'sk',name:'Slovak',native:'Slovenčina'},{code:'sl',name:'Slovenian',native:'Slovenščina'},
    {code:'lt',name:'Lithuanian',native:'Lietuvių'},{code:'lv',name:'Latvian',native:'Latviešu'},
    {code:'et',name:'Estonian',native:'Eesti'},{code:'fa',name:'Persian',native:'فارسی'},
    {code:'sw',name:'Swahili',native:'Kiswahili'},{code:'am',name:'Amharic',native:'አማርኛ'},
    {code:'zu',name:'Zulu',native:'isiZulu'},{code:'af',name:'Afrikaans',native:'Afrikaans'},
    {code:'my',name:'Burmese',native:'မြန်မာ'},{code:'km',name:'Khmer',native:'ខ្មែរ'},
    {code:'lo',name:'Lao',native:'ລາວ'},{code:'ne',name:'Nepali',native:'नेपाली'},
    {code:'si',name:'Sinhala',native:'සිංහල'},{code:'ka',name:'Georgian',native:'ქართული'},
    {code:'hy',name:'Armenian',native:'Հայerеն'},{code:'az',name:'Azerbaijani',native:'Azərbaycan'},
    {code:'kk',name:'Kazakh',native:'Қазақ'},{code:'uz',name:'Uzbek',native:"O'zbek"},
    {code:'mn',name:'Mongolian',native:'Монгол'},{code:'is',name:'Icelandic',native:'Íslenska'},
    {code:'mt',name:'Maltese',native:'Malti'},{code:'sq',name:'Albanian',native:'Shqip'},
    {code:'mk',name:'Macedonian',native:'Македонски'},{code:'bs',name:'Bosnian',native:'Bosanski'},
    {code:'ca',name:'Catalan',native:'Català'},{code:'cy',name:'Welsh',native:'Cymraeg'},
    {code:'ha',name:'Hausa',native:'Hausa'},{code:'yo',name:'Yoruba',native:'Yorùbá'},
    {code:'ig',name:'Igbo',native:'Igbo'},{code:'so',name:'Somali',native:'Soomaali'},
];

const BCP47_MAP = {
    'en':'en-US','fr':'fr-FR','es':'es-ES','de':'de-DE','it':'it-IT','pt':'pt-PT',
    'ru':'ru-RU','ja':'ja-JP','ko':'ko-KR','zh':'zh-CN','zh-TW':'zh-TW','ar':'ar-SA',
    'hi':'hi-IN','bn':'bn-BD','te':'te-IN','ta':'ta-IN','mr':'mr-IN','gu':'gu-IN',
    'kn':'kn-IN','ml':'ml-IN','pa':'pa-IN','ur':'ur-PK','th':'th-TH','vi':'vi-VN',
    'id':'id-ID','ms':'ms-MY','fil':'fil-PH','tr':'tr-TR','pl':'pl-PL','uk':'uk-UA',
    'nl':'nl-NL','el':'el-GR','he':'iw-IL','sv':'sv-SE','da':'da-DK','no':'nb-NO',
    'fi':'fi-FI','cs':'cs-CZ','hu':'hu-HU','ro':'ro-RO','bg':'bg-BG','hr':'hr-HR',
    'sk':'sk-SK','sl':'sl-SI','lt':'lt-LT','lv':'lv-LV','et':'et-EE','fa':'fa-IR',
    'sw':'sw-KE','af':'af-ZA','ka':'ka-GE','hy':'hy-AM','az':'az-AZ','kk':'kk-KZ',
    'uz':'uz-UZ','mn':'mn-MN','ne':'ne-NP','si':'si-LK','km':'km-KH','my':'my-MM','am':'am-ET',
};

// =============================================================================
// APP STATE
// =============================================================================
const APP = {
    user: null, isGuest: false, currentPage: 'home',
    currentDocFile: null, currentAudioFile: null, currentVideoFile: null,
};

let currentTheme = localStorage.getItem('theme') || 'dark';
let originalMeetingRoomHTML = '';

// =============================================================================
// HELPERS
// =============================================================================
function $(sel){return document.querySelector(sel);}
function $$(sel){return document.querySelectorAll(sel);}
function getLanguageName(code){const l=LANGUAGES.find(x=>x.code===code);return l?l.name:code;}
function generateCode(){
    const c='ABCDEFGHIJKLMNOPQRSTUVWXYZ',n='0123456789';
    let r='';for(let i=0;i<3;i++)r+=c[Math.floor(Math.random()*c.length)];r+='-';
    for(let i=0;i<3;i++)r+=n[Math.floor(Math.random()*n.length)];return r;
}
function formatTime(s){const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');}
function formatFileSize(b){if(b<1024)return b+' B';if(b<1048576)return(b/1024).toFixed(1)+' KB';return(b/1048576).toFixed(1)+' MB';}
function escHtml(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function isMobileBrowser(){return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);}
function hasSpeechRecognition(){return !!(window.SpeechRecognition||window.webkitSpeechRecognition);}

function showToast(msg,type='info'){
    const c=document.getElementById('toastContainer');if(!c)return;
    const t=document.createElement('div');t.className='toast '+type;
    const icons={success:'fa-check-circle',error:'fa-exclamation-circle',warning:'fa-exclamation-triangle',info:'fa-info-circle'};
    t.innerHTML='<i class="fas '+(icons[type]||icons.info)+'"></i><span>'+escHtml(msg)+'</span><button class="toast-close" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></button>';
    c.appendChild(t);setTimeout(()=>{if(t.parentNode)t.remove();},4500);
}

function createRecognition(){
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!SR)return null;
    const r=new SR();r.continuous=!isMobileBrowser();r.interimResults=true;r.maxAlternatives=1;return r;
}

function speakText(textOrId,lang){
    let text;
    if(typeof textOrId==='string'&&document.getElementById(textOrId)){
        const el=document.getElementById(textOrId);text=el?(el.textContent||el.value||''):textOrId;
    }else{text=String(textOrId);}
    if(!text||!text.trim()){showToast('No text to speak','warning');return;}
    window.speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);u.lang=BCP47_MAP[lang]||lang||'en-US';u.rate=0.92;
    const voices=window.speechSynthesis.getVoices();
    const v=voices.find(x=>x.lang.startsWith(lang));if(v)u.voice=v;
    window.speechSynthesis.speak(u);
}

function copyText(id){
    const el=document.getElementById(id);if(!el)return;
    const t=el.textContent||el.value||'';
    if(!t.trim()){showToast('No text to copy','warning');return;}
    navigator.clipboard.writeText(t).then(()=>showToast('Copied!','success'));
}

function clearText(id){
    const el=document.getElementById(id);if(!el)return;
    if(el.tagName==='TEXTAREA'||el.tagName==='INPUT')el.value='';else el.textContent='';
}

function swapLanguages(prefix){
    const s=document.getElementById(prefix+'SourceLang'),t=document.getElementById(prefix+'TargetLang');
    if(s&&t){const v=s.value;s.value=t.value;t.value=v;}
}

function navigateTo(page){
    if(!page)return;
    console.log('[Navigate] Going to page:', page);
    APP.currentPage=page;
    $$('.page').forEach(p=>p.classList.remove('active'));
    const pageMap={
        'home':'homePage','microphone':'microphonePage','text':'textPage','audio':'audioPage',
        'video':'videoPage','document':'documentPage','meeting':'meetingPage','talk':'talkPage',
        'history':'historyPage','settings':'settingsPage','terms':'termsPage','privacy':'privacyPage'
    };
    const target=document.getElementById(pageMap[page]);if(target)target.classList.add('active');
    $$('.nav-link').forEach(l=>l.classList.remove('active'));
    const activeNav=document.querySelector('.nav-link[data-page="'+page+'"]');if(activeNav)activeNav.classList.add('active');
    const titles={'home':'Home','microphone':'Microphone Translation','text':'Text Translation','audio':'Audio File Translation',
        'video':'Video Translation','document':'Document Translation','meeting':'Meeting Room','talk':"Let's Talk",
        'history':'Translation History','settings':'Settings','terms':'Terms of Service','privacy':'Privacy Policy'};
    const titleEl=document.getElementById('pageTitle');if(titleEl)titleEl.textContent=titles[page]||'Vox Connect';
    const sidebar=document.getElementById('sidebar');if(sidebar)sidebar.classList.remove('open');
    if(page==='history'){
        console.log('[Navigate] Triggering loadTranslationHistory()');
        loadTranslationHistory();
    }
}

// ===== POLICY MODAL FUNCTIONS =====
function openTermsModal() {
    console.log('[DEBUG] openTermsModal called');
    const modal = document.getElementById('termsModal');
    console.log('[DEBUG] termsModal element:', modal);
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        console.log('[DEBUG] Terms modal opened, classes:', modal.className);
    } else {
        console.error('[DEBUG] termsModal element not found');
    }
}

function closeTermsModal() {
    console.log('[DEBUG] closeTermsModal called');
    const modal = document.getElementById('termsModal');
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = 'auto';
        console.log('[DEBUG] Terms modal closed');
    }
}

function openPrivacyModal() {
    console.log('[DEBUG] openPrivacyModal called');
    const modal = document.getElementById('privacyModal');
    console.log('[DEBUG] privacyModal element:', modal);
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        console.log('[DEBUG] Privacy modal opened, classes:', modal.className);
    } else {
        console.error('[DEBUG] privacyModal element not found');
    }
}

function closePrivacyModal() {
    console.log('[DEBUG] closePrivacyModal called');
    const modal = document.getElementById('privacyModal');
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = 'auto';
        console.log('[DEBUG] Privacy modal closed');
    }
}

// Close modals when clicking outside
document.addEventListener('click', function(e) {
    const termsModal = document.getElementById('termsModal');
    const privacyModal = document.getElementById('privacyModal');
    if (termsModal && !termsModal.classList.contains('hidden') && e.target === termsModal) {
        closeTermsModal();
    }
    if (privacyModal && !privacyModal.classList.contains('hidden') && e.target === privacyModal) {
        closePrivacyModal();
    }
});

// ===== END POLICY MODAL FUNCTIONS =====

// =============================================================================
// THEME
// =============================================================================
function applyTheme(theme){document.documentElement.setAttribute('theme',theme);}

async function initTheme(){
    const savedTheme=localStorage.getItem('theme')||'dark';
    const token=localStorage.getItem('lf_token');
    if(token&&!APP.isGuest){
        try{
            const r=await fetch('/api/settings/theme',{headers:{'Authorization':'Bearer '+token}});
            if(r.ok){const d=await r.json();if(d.theme)localStorage.setItem('theme',d.theme);}
        }catch(e){}
    }
    const t=localStorage.getItem('theme')||'dark';
    currentTheme=t;
    const actual=t==='system'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):t;
    applyTheme(actual);
    const sel=document.getElementById('themeSelect');if(sel)sel.value=t;
    updateAuthThemeIcon();
}

async function setTheme(theme){
    localStorage.setItem('theme',theme);currentTheme=theme;
    const actual=theme==='system'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):theme;
    applyTheme(actual);
    const token=localStorage.getItem('lf_token');
    if(token&&!APP.isGuest){
        try{await fetch('/api/settings/theme',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({theme})});}catch(e){}
    }
    const sel=document.getElementById('themeSelect');if(sel)sel.value=theme;
    updateAuthThemeIcon();
}

window.toggleThemeQuick=function(){setTheme(currentTheme==='dark'?'light':'dark');};

function updateAuthThemeIcon(){
    const btn=document.getElementById('authThemeToggle');if(!btn)return;
    const icon=btn.querySelector('i');if(!icon)return;
    const isDark=(currentTheme==='dark'||(currentTheme==='system'&&!window.matchMedia('(prefers-color-scheme: light)').matches));
    icon.className=isDark?'fas fa-sun':'fas fa-moon';
    btn.title=isDark?'Switch to Light Mode':'Switch to Dark Mode';
}

// =============================================================================
// POPULATE LANGUAGE SELECTORS
// =============================================================================
function populateLanguageSelectors(){
    const ids=['micSourceLang','micTargetLang','textSourceLang','textTargetLang','audioSourceLang','audioTargetLang',
        'videoSourceLang','videoTargetLang','docSourceLang','docTargetLang','meetingCreateLang','meetingJoinLang',
        'captionLang','personALang','personBLang','settingsPreferredLang','signupLanguage'];
    ids.forEach(id=>{
        const sel=document.getElementById(id);if(!sel)return;
        sel.innerHTML='';
        LANGUAGES.forEach(lang=>{
            const opt=document.createElement('option');opt.value=lang.code;
            opt.textContent=lang.name+(lang.native&&lang.native!==lang.name?' ('+lang.native+')':'');
            sel.appendChild(opt);
        });
    });
    // Add auto-detect option to source selectors
    ['micSourceLang','textSourceLang','audioSourceLang','videoSourceLang','docSourceLang'].forEach(id=>{
        const sel=document.getElementById(id);if(!sel)return;
        const opt=document.createElement('option');opt.value='auto';opt.textContent='Auto-detect';
        sel.insertBefore(opt,sel.firstChild);sel.value='auto';
    });
    const defaults={'micTargetLang':'es','textTargetLang':'es','audioTargetLang':'es','videoTargetLang':'es','docTargetLang':'es','personBLang':'es'};
    Object.keys(defaults).forEach(id=>{const el=document.getElementById(id);if(el)el.value=defaults[id];});
    // History filters
    ['historySourceFilter','historyTargetFilter'].forEach(id=>{
        const sel=document.getElementById(id);if(!sel)return;
        const def=document.createElement('option');def.value='';def.textContent=id.includes('Source')?'All Source Languages':'All Target Languages';
        sel.innerHTML='';sel.appendChild(def);
        LANGUAGES.forEach(lang=>{const opt=document.createElement('option');opt.value=lang.code;opt.textContent=lang.name;sel.appendChild(opt);});
    });
}

// =============================================================================
// TRANSLATION API
// =============================================================================
async function translateText(text,sourceLang,targetLang){
    if(!text||!text.trim())return '';
    if(sourceLang&&targetLang&&sourceLang===targetLang)return text;
    try{
        const token=localStorage.getItem('lf_token');
        const headers={'Content-Type':'application/json'};
        if(token)headers['Authorization']='Bearer '+token;
        const r=await fetch('/api/translate',{method:'POST',headers,
            body:JSON.stringify({text,source_lang:sourceLang||'auto',target_lang:targetLang})});
        if(!r.ok)throw new Error('server error');
        const d=await r.json();return d.translated_text||text;
    }catch(e){
        // MyMemory API fallback — same source as reference translation.ts
        try{
            const lp=(sourceLang||'en')+'|'+targetLang;
            const url='https://api.mymemory.translated.net/get?q='+encodeURIComponent(text)+'&langpair='+encodeURIComponent(lp);
            const r2=await fetch(url);const d2=await r2.json();
            if(d2.responseStatus===200&&d2.responseData&&d2.responseData.translatedText&&
               d2.responseData.translatedText!==text)return d2.responseData.translatedText;
        }catch(_){}
        return text;
    }
}

// =============================================================================
// AUTH HELPERS
// =============================================================================
function showErr(formId,msg){
    const el=document.getElementById(formId+'Error');
    if(el){el.textContent=msg;el.style.display='block';}
    showToast(msg,'error');
}
function clearErr(formId){
    const el=document.getElementById(formId+'Error');
    if(el){el.textContent='';el.style.display='none';}
}

// =============================================================================
// LOGIN — FIX: use button onclick not form submit
// =============================================================================
async function handleLogin(e){
    if(e){e.preventDefault();e.stopPropagation();}
    clearErr('login');
    const emailVal=(document.getElementById('loginEmail').value||'').trim();
    const pw=document.getElementById('loginPassword').value||'';
    const remember=document.getElementById('rememberMe')&&document.getElementById('rememberMe').checked;
    if(!emailVal){showErr('login','Please enter your email or username');return;}
    if(!pw){showErr('login','Please enter your password');return;}
    const btn=document.getElementById('loginSubmitBtn');
    if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i><span>Signing In...</span>';}
    try{
        const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({login_id:emailVal,password:pw,remember_me:remember})});
        const d=await r.json();
        if(!r.ok){showErr('login',d.detail||d.error||'Login failed');return;}
        if(!d.token||!d.user){showErr('login','Invalid response from server');console.error('[Login] Missing token or user in response:',d);return;}
        localStorage.setItem('lf_token',d.token);
        APP.user={id:d.user.id,fullName:d.user.full_name,username:d.user.username,email:d.user.email,preferredLanguage:d.user.preferred_language};
        APP.isGuest=false;
        showToast('Welcome back, '+APP.user.fullName+'!','success');
        setTimeout(showApp,400);
    }catch(err){showErr('login','Network error — server may be offline');console.error('[Login Error]',err);}
    finally{if(btn){btn.disabled=false;btn.innerHTML='<i class="fas fa-sign-in-alt"></i><span>Login</span>';}}
}

// =============================================================================
// SIGNUP — FIX: use button onclick not form submit
// =============================================================================
async function handleSignup(e){
    if(e){e.preventDefault();e.stopPropagation();}
    clearErr('signup');
    const name=(document.getElementById('signupFullName').value||'').trim();
    const uname=(document.getElementById('signupUsername').value||'').trim();
    const email=(document.getElementById('signupEmail').value||'').trim();
    const pw=document.getElementById('signupPassword').value||'';
    const cpw=document.getElementById('signupConfirmPassword').value||'';
    const lang=document.getElementById('signupLanguage').value||'en';
    if(!name){showErr('signup','Please enter your full name');return;}
    if(!uname||uname.length<3){showErr('signup','Username must be at least 3 characters');return;}
    if(!/^[a-z0-9_-]+$/i.test(uname)){showErr('signup','Username: letters, numbers, hyphens, underscores only');return;}
    if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){showErr('signup','Please enter a valid email');return;}
    if(!pw||pw.length<6){showErr('signup','Password must be at least 6 characters');return;}
    if(pw!==cpw){showErr('signup','Passwords do not match');return;}
    const btn=document.getElementById('signupSubmitBtn');
    if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i><span>Creating Account...</span>';}
    try{
        const r=await fetch('/api/auth/signup',{method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({username:uname,email:email,password:pw,full_name:name,preferred_language:lang})});
        const d=await r.json();
        if(!r.ok){showErr('signup',d.detail||d.error||'Registration failed');return;}
        if(!d.token||!d.user){showErr('signup','Invalid response from server');console.error('[Signup] Missing token or user in response:',d);return;}
        localStorage.setItem('lf_token',d.token);
        APP.user={id:d.user.id,fullName:d.user.full_name,username:d.user.username,email:d.user.email,preferredLanguage:d.user.preferred_language};
        APP.isGuest=false;
        showToast('Account created! Welcome '+name+'!','success');
        setTimeout(showApp,400);
    }catch(err){showErr('signup','Network error — server may be offline');console.error('[Signup Error]',err);}
    finally{if(btn){btn.disabled=false;btn.innerHTML='<i class="fas fa-user-plus"></i><span>Create Account</span>';}}
}

function continueAsGuest(){
    APP.user={id:0,fullName:'Guest User',username:'guest',email:'guest@voxconnect.app',preferredLanguage:'en'};
    APP.isGuest=true;
    showToast('Welcome, Guest! Translations work but history is disabled.','info');
    setTimeout(showApp,300);
}

function handleForgotPassword(e){if(e)e.preventDefault();showToast('Reset your password via Settings > Change Password after logging in.','info');}

async function logout(){
    const token=localStorage.getItem('lf_token');
    if(token&&!APP.isGuest){try{await fetch('/api/auth/logout',{method:'POST',headers:{'Authorization':'Bearer '+token}});}catch(e){}}
    APP.user=null;APP.isGuest=false;localStorage.removeItem('lf_token');
    document.getElementById('authModal').classList.remove('hidden');document.getElementById('authModal').style.display='';
    document.getElementById('app').classList.add('hidden');showToast('Logged out','info');
}

async function checkAuth(){
    const token=localStorage.getItem('lf_token');if(!token)return;
    try{
        const r=await fetch('/api/auth/me',{headers:{'Authorization':'Bearer '+token}});
        if(r.ok){const d=await r.json();APP.user={id:d.user.id,fullName:d.user.full_name,username:d.user.username,email:d.user.email,preferredLanguage:d.user.preferred_language};APP.isGuest=false;showApp();}
        else{localStorage.removeItem('lf_token');}
    }catch(err){localStorage.removeItem('lf_token');}
}

function showApp(){
    document.getElementById('authModal').classList.add('hidden');document.getElementById('authModal').style.display='none';
    document.getElementById('app').classList.remove('hidden');
    if(APP.user){
        const n=document.getElementById('userName'),e=document.getElementById('userEmail');
        if(n)n.textContent=APP.user.fullName||'User';if(e)e.textContent=APP.user.email||'';
    }
    initTheme();
}

// =============================================================================
// MICROPHONE TRANSLATION
// =============================================================================
function initMicrophone(){
    const btn=document.getElementById('micButton');const translateBtn=document.getElementById('micTranslateBtn');
    if(!btn)return;
    let recognition=null,isRecording=false,finalBuffer='',translateTimer=null,lastRecognizedText='';

    function buildAndStart(){
        if(!isRecording)return;
        recognition=createRecognition();
        if(!recognition){showToast('Speech recognition not supported','error');return;}
        const srcLang=document.getElementById('micSourceLang').value;
        const tgtLang=document.getElementById('micTargetLang').value;
        recognition.lang=BCP47_MAP[srcLang]||srcLang||'en-US';
        recognition.onstart=function(){btn.classList.add('recording');document.getElementById('micStatus').textContent='Listening... Click to stop';document.getElementById('audioVisualizer').classList.add('active');};
        recognition.onresult=async function(ev){
            let interim='';
            for(let i=ev.resultIndex;i<ev.results.length;i++){
                const t=ev.results[i][0].transcript;
                if(ev.results[i].isFinal){finalBuffer+=(finalBuffer?' ':'')+t.trim();}
                else{interim+=t;}
            }
            const full=(finalBuffer+(interim?(finalBuffer?' ':'')+interim:'')).trim();
            const srcEl=document.getElementById('micSourceText');if(srcEl)srcEl.textContent=full||'Listening...';
            if(finalBuffer.trim()){
                clearTimeout(translateTimer);
                translateTimer=setTimeout(async()=>{
                    const sentence=finalBuffer.trim();finalBuffer='';if(!sentence)return;
                    lastRecognizedText=sentence;if(translateBtn)translateBtn.disabled=false;
                    const tgtEl=document.getElementById('micTargetText');
                    if(tgtEl)tgtEl.innerHTML='<i class="fas fa-spinner fa-spin"></i> Translating...';
                    const translated=await translateText(sentence,srcLang,tgtLang);
                    if(tgtEl)tgtEl.textContent=translated;
                    if(document.getElementById('autoSpeak')&&document.getElementById('autoSpeak').checked)speakText(translated,tgtLang);
                },isMobileBrowser()?1500:800);
            }
        };
        recognition.onerror=function(e){if(e.error==='not-allowed')showToast('Microphone access denied','error');};
        recognition.onend=function(){
            if(isRecording){setTimeout(buildAndStart,isMobileBrowser()?400:150);}
            else{btn.classList.remove('recording');document.getElementById('audioVisualizer').classList.remove('active');document.getElementById('micStatus').textContent='Click to start speaking';}
        };
        try{recognition.start();}catch(e){console.warn('[Mic] start failed:',e);}
    }

    btn.onclick=async function(){
        if(isRecording){
            isRecording=false;if(recognition)recognition.stop();if(translateTimer)clearTimeout(translateTimer);
            const sentence=finalBuffer.trim();finalBuffer='';
            if(sentence){
                const srcLang=document.getElementById('micSourceLang').value;const tgtLang=document.getElementById('micTargetLang').value;
                lastRecognizedText=sentence;if(translateBtn)translateBtn.disabled=false;
                const tgtEl=document.getElementById('micTargetText');
                if(tgtEl)tgtEl.innerHTML='<i class="fas fa-spinner fa-spin"></i> Translating...';
                const translated=await translateText(sentence,srcLang,tgtLang);
                if(tgtEl)tgtEl.textContent=translated;
                if(document.getElementById('autoSpeak')&&document.getElementById('autoSpeak').checked)speakText(translated,tgtLang);
            }
        }else{isRecording=true;finalBuffer='';buildAndStart();}
    };

    if(translateBtn){
        translateBtn.onclick=async function(){
            if(!lastRecognizedText){showToast('No recognized text. Speak first!','warning');return;}
            const srcLang=document.getElementById('micSourceLang').value;const tgtLang=document.getElementById('micTargetLang').value;
            const srcEl=document.getElementById('micSourceText');const tgtEl=document.getElementById('micTargetText');
            if(srcEl)srcEl.textContent=lastRecognizedText;
            translateBtn.disabled=true;translateBtn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Translating...';
            if(tgtEl)tgtEl.innerHTML='<i class="fas fa-spinner fa-spin"></i> Translating...';
            try{
                const translated=await translateText(lastRecognizedText,srcLang,tgtLang);
                if(tgtEl)tgtEl.textContent=translated;
                if(document.getElementById('autoSpeak')&&document.getElementById('autoSpeak').checked)speakText(translated,tgtLang);
                showToast('Translated to '+getLanguageName(tgtLang),'success');
            }catch(err){showToast('Translation failed','error');}
            finally{translateBtn.disabled=false;translateBtn.innerHTML='<i class="fas fa-language"></i><span>Translate</span>';}
        };
    }
}

// =============================================================================
// TEXT TRANSLATION
// =============================================================================
function initTextTranslation(){
    const btn=document.getElementById('translateTextBtn');const srcArea=document.getElementById('sourceTextArea');const tgtArea=document.getElementById('targetTextArea');
    if(!srcArea||!tgtArea)return;
    let debounce;
    srcArea.addEventListener('input',function(){
        const cc=document.getElementById('charCount');if(cc)cc.textContent=srcArea.value.length;
        clearTimeout(debounce);debounce=setTimeout(doTranslate,700);
    });
    if(btn)btn.onclick=doTranslate;
    async function doTranslate(){
        const text=srcArea.value.trim();if(!text){tgtArea.value='';return;}
        const src=(document.getElementById('textSourceLang').value)||'auto';const tgt=document.getElementById('textTargetLang').value;
        if(!tgt)return;
        if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i>';}
        try{const t=await translateText(text,src,tgt);tgtArea.value=t||'';}
        catch(e){showToast('Translation failed','error');}
        finally{if(btn){btn.disabled=false;btn.innerHTML='<i class="fas fa-language"></i><span>Translate</span>';}}
    }
}

// =============================================================================
// AUDIO TRANSLATION
// =============================================================================
function initAudioTranslation(){
    const uploadArea=document.getElementById('audioUploadArea');const fileInput=document.getElementById('audioFileInput');const processBtn=document.getElementById('processAudioBtn');
    if(!uploadArea||!fileInput)return;
    uploadArea.onclick=function(){fileInput.click();};
    uploadArea.ondragover=function(e){e.preventDefault();uploadArea.classList.add('drag-over');};
    uploadArea.ondragleave=function(){uploadArea.classList.remove('drag-over');};
    uploadArea.ondrop=function(e){e.preventDefault();uploadArea.classList.remove('drag-over');if(e.dataTransfer.files[0])handleAudioFile(e.dataTransfer.files[0]);};
    fileInput.onchange=function(){if(fileInput.files[0])handleAudioFile(fileInput.files[0]);};
    function handleAudioFile(file){
        APP.currentAudioFile=file;
        document.getElementById('audioFileName').textContent=file.name;document.getElementById('audioFileSize').textContent=formatFileSize(file.size);
        document.getElementById('audioFileInfo').classList.remove('hidden');uploadArea.classList.add('hidden');
        if(processBtn)processBtn.disabled=false;
    }
    window.removeAudioFile=function(){
        APP.currentAudioFile=null;document.getElementById('audioFileInfo').classList.add('hidden');uploadArea.classList.remove('hidden');
        if(processBtn)processBtn.disabled=true;document.getElementById('audioResult').classList.add('hidden');fileInput.value='';
    };
    if(!processBtn)return;
    processBtn.onclick=async function(){
        if(!APP.currentAudioFile)return;
        const prog=document.getElementById('audioProgress');const bar=document.getElementById('audioProgressBar');const txt=document.getElementById('audioProgressText');
        prog.classList.remove('hidden');processBtn.disabled=true;
        const steps=['Uploading audio...','Transcribing speech...','Translating text...','Finalizing...'];
        let si=0;const iv=setInterval(()=>{if(si<steps.length){txt.textContent=steps[si];bar.style.width=((si+1)*25)+'%';si++;}},600);
        const fd=new FormData();fd.append('audio',APP.currentAudioFile);fd.append('source_lang',document.getElementById('audioSourceLang').value||'auto');fd.append('target_lang',document.getElementById('audioTargetLang').value||'en');if(APP.user&&!APP.isGuest&&APP.user.id)fd.append('user_id',String(APP.user.id));
        try{
            const r=await fetch('/process_audio',{method:'POST',body:fd});clearInterval(iv);bar.style.width='100%';txt.textContent='Complete!';
            if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.detail||e.error||'Server error '+r.status);}
            const d=await r.json();if(!d.success)throw new Error(d.error||'Processing failed');
            document.getElementById('audioSourceText').textContent=d.transcription||'';document.getElementById('audioTargetText').textContent=d.translation||'';
            document.getElementById('audioResult').classList.remove('hidden');
            if(d.audio_b64){try{const blob=new Blob([Uint8Array.from(atob(d.audio_b64),c=>c.charCodeAt(0))],{type:'audio/mpeg'});new Audio(URL.createObjectURL(blob)).play();}catch(e){}}
            else if(d.translation)speakText(d.translation,document.getElementById('audioTargetLang').value);
            showToast('Audio processed successfully!','success');
        }catch(err){clearInterval(iv);showToast('Error: '+err.message,'error');}
        finally{prog.classList.add('hidden');processBtn.disabled=false;}
    };
}

// =============================================================================
// VIDEO TRANSLATION
// =============================================================================
function initVideoTranslation(){
    const uploadArea=document.getElementById('videoUploadArea');const fileInput=document.getElementById('videoFileInput');const processBtn=document.getElementById('processVideoBtn');
    if(!uploadArea||!fileInput)return;
    uploadArea.onclick=function(){fileInput.click();};
    uploadArea.ondragover=function(e){e.preventDefault();uploadArea.classList.add('drag-over');};
    uploadArea.ondragleave=function(){uploadArea.classList.remove('drag-over');};
    uploadArea.ondrop=function(e){e.preventDefault();uploadArea.classList.remove('drag-over');if(e.dataTransfer.files[0])handleVideoFile(e.dataTransfer.files[0]);};
    fileInput.onchange=function(){if(fileInput.files[0])handleVideoFile(fileInput.files[0]);};
    function handleVideoFile(file){
        if(file.size>25*1024*1024){showToast('Video too large. Maximum size is 25 MB.','error');fileInput.value='';return;}
        const allowed=/\.(mp4|webm|mov|avi|mkv|m4v)$/i;
        if(!allowed.test(file.name)){showToast('Unsupported video format.','error');fileInput.value='';return;}
        APP.currentVideoFile=file;
        document.getElementById('videoFileName').textContent=file.name;document.getElementById('videoFileSize').textContent=formatFileSize(file.size);
        document.getElementById('videoFileInfo').classList.remove('hidden');uploadArea.classList.add('hidden');
        const player=document.getElementById('videoPlayer');player.src=URL.createObjectURL(file);document.getElementById('videoPlayerContainer').classList.remove('hidden');
        if(processBtn)processBtn.disabled=false;
    }
    window.removeVideoFile=function(){
        APP.currentVideoFile=null;document.getElementById('videoFileInfo').classList.add('hidden');uploadArea.classList.remove('hidden');
        document.getElementById('videoPlayerContainer').classList.add('hidden');document.getElementById('videoSubtitles').classList.add('hidden');
        if(processBtn)processBtn.disabled=true;fileInput.value='';
    };
    if(!processBtn)return;
    processBtn.onclick=async function(){
        if(!APP.currentVideoFile)return;
        const prog=document.getElementById('videoProgress');const bar=document.getElementById('videoProgressBar');const txt=document.getElementById('videoProgressText');
        prog.classList.remove('hidden');processBtn.disabled=true;document.getElementById('videoSubtitles').classList.add('hidden');
        const steps=[{p:10,m:'Uploading video...'},{p:30,m:'Extracting audio...'},{p:55,m:'Transcribing speech...'},{p:75,m:'Translating...'},{p:90,m:'Building SRT...'}];
        let si=0;const iv=setInterval(()=>{if(si<steps.length){bar.style.width=steps[si].p+'%';txt.textContent=steps[si].m;si++;}},2500);
        const fd=new FormData();fd.append('video',APP.currentVideoFile);fd.append('source_lang',document.getElementById('videoSourceLang').value||'auto');fd.append('target_lang',document.getElementById('videoTargetLang').value||'en');
        try{
            const r=await fetch('/process_video',{method:'POST',body:fd});clearInterval(iv);bar.style.width='100%';txt.textContent='Complete!';
            if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.detail||e.error||'Server error '+r.status);}
            const d=await r.json();if(!d.success)throw new Error(d.error||'Processing failed');
            const tgtLang=document.getElementById('videoTargetLang').value||'en';
            const allTranslated=d.subtitles.map(s=>s.translated).join(' ');
            const subDiv=document.getElementById('videoSubtitles');
            let html='<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px"><span style="font-weight:600">Subtitles — '+d.subtitles.length+' segments</span><div style="display:flex;gap:8px"><button id="speakAllBtn" class="btn btn-outline btn-small"><i class="fas fa-volume-up"></i> Speak All</button><button id="downloadSrtBtn" class="btn btn-outline btn-small"><i class="fas fa-download"></i> SRT</button></div></div><div style="max-height:60vh;overflow-y:auto">';
            d.subtitles.forEach(s=>{html+='<div style="border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-bottom:8px;background:var(--surface2)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px"><span style="font-size:0.72em;opacity:0.5;font-family:monospace">'+s.start_time+' → '+s.end_time+'</span></div><div style="font-size:0.82em;opacity:0.5;font-style:italic;margin-bottom:4px">'+escHtml(s.original)+'</div><div style="font-size:0.95em;font-weight:600">'+escHtml(s.translated)+'</div></div>';});
            html+='</div>';subDiv.innerHTML=html;subDiv.classList.remove('hidden');
            document.getElementById('speakAllBtn').onclick=function(){speakText(allTranslated,tgtLang);};
            document.getElementById('downloadSrtBtn').onclick=function(){const blob=new Blob([d.srt],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=APP.currentVideoFile.name.replace(/\.[^.]+$/,'')+'_subtitles.srt';a.click();showToast('SRT downloaded!','success');};
            showToast('Done! '+d.subtitles.length+' segments.','success');
        }catch(err){clearInterval(iv);showToast('Error: '+err.message,'error');}
        finally{setTimeout(()=>{prog.classList.add('hidden');},1500);processBtn.disabled=false;}
    };
}

// =============================================================================
// DOCUMENT TRANSLATION
// =============================================================================
function initDocumentTranslation(){
    const uploadArea=document.getElementById('docUploadArea');const fileInput=document.getElementById('docFileInput');const translateBtn=document.getElementById('translateDocBtn');const removeBtn=document.getElementById('removeDocFileBtn');const docFileInfo=document.getElementById('docFileInfo');
    if(!uploadArea||!fileInput)return;
    uploadArea.onclick=function(e){if(e.target!==fileInput)fileInput.click();};
    uploadArea.ondragover=function(e){e.preventDefault();uploadArea.classList.add('drag-over');};
    uploadArea.ondragleave=function(){uploadArea.classList.remove('drag-over');};
    uploadArea.ondrop=function(e){e.preventDefault();uploadArea.classList.remove('drag-over');if(e.dataTransfer.files&&e.dataTransfer.files[0])loadDocFile(e.dataTransfer.files[0]);};
    fileInput.onchange=function(){if(fileInput.files&&fileInput.files[0])loadDocFile(fileInput.files[0]);};
    function loadDocFile(file){
        if(file.size>50*1024*1024){showToast('File too large. Max 50MB.','error');return;}
        APP.currentDocFile=file;
        document.getElementById('docFileName').textContent=file.name;document.getElementById('docFileSize').textContent=formatFileSize(file.size);
        docFileInfo.style.display='flex';docFileInfo.classList.remove('hidden');uploadArea.style.display='none';
        if(translateBtn){translateBtn.disabled=false;translateBtn.style.opacity='1';translateBtn.style.cursor='pointer';}
        document.getElementById('docResult').style.display='none';showToast('File loaded: '+file.name,'success');
    }
    if(removeBtn){
        removeBtn.onclick=function(e){
            e.stopPropagation();APP.currentDocFile=null;docFileInfo.style.display='none';docFileInfo.classList.add('hidden');
            uploadArea.style.display='';
            if(translateBtn){translateBtn.disabled=true;translateBtn.style.opacity='0.5';translateBtn.style.cursor='not-allowed';}
            document.getElementById('docResult').style.display='none';document.getElementById('docProgress').style.display='none';fileInput.value='';
            showToast('File removed','info');
        };
    }
    if(!translateBtn)return;
    translateBtn.onclick=async function(){
        if(!APP.currentDocFile){showToast('Please upload a document first','warning');return;}
        const srcLang=document.getElementById('docSourceLang').value||'auto';const tgtLang=document.getElementById('docTargetLang').value||'en';
        const prog=document.getElementById('docProgress');const bar=document.getElementById('docProgressBar');const txt=document.getElementById('docProgressText');
        prog.style.display='block';prog.classList.remove('hidden');document.getElementById('docResult').style.display='none';
        translateBtn.disabled=true;translateBtn.style.opacity='0.5';
        const steps=[{p:10,m:'Uploading...'},{p:30,m:'Extracting text...'},{p:55,m:'Translating paragraphs...'},{p:80,m:'Generating audio...'},{p:92,m:'Finalizing...'}];
        let si=0;const iv=setInterval(()=>{if(si<steps.length){bar.style.width=steps[si].p+'%';txt.textContent=steps[si].m;si++;}},1800);
        try{
            const fd=new FormData();fd.append('document',APP.currentDocFile);fd.append('source_lang',srcLang);fd.append('target_lang',tgtLang);fd.append('tts','true');if(APP.user&&!APP.isGuest&&APP.user.id)fd.append('user_id',String(APP.user.id));
            const r=await fetch('/process_document',{method:'POST',body:fd});clearInterval(iv);bar.style.width='100%';txt.textContent='Complete!';
            if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.detail||e.error||'Server error '+r.status);}
            const d=await r.json();if(!d.success)throw new Error(d.error||'Processing failed');
            document.getElementById('docOriginalText').textContent=d.original_text||'';document.getElementById('docTranslatedText').textContent=d.translated_text||'';
            document.getElementById('docResult').style.display='block';document.getElementById('docResult').classList.remove('hidden');
            setTimeout(()=>{prog.style.display='none';},1500);showToast('Translated '+d.paragraph_count+' paragraphs!','success');
            if(d.audio_b64){try{const blob=new Blob([Uint8Array.from(atob(d.audio_b64),c=>c.charCodeAt(0))],{type:'audio/mpeg'});new Audio(URL.createObjectURL(blob)).play();}catch(e){}}
            const translatedText=d.translated_text||'';
            const dlBtn=document.getElementById('docDownloadBtn');if(dlBtn)dlBtn.onclick=function(){const blob=new Blob([translatedText],{type:'text/plain;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='translated_'+APP.currentDocFile.name.replace(/\.[^.]+$/,'')+'.txt';a.click();showToast('Downloaded!','success');};
            const cpBtn=document.getElementById('docCopyBtn');if(cpBtn)cpBtn.onclick=function(){navigator.clipboard.writeText(translatedText).then(()=>showToast('Copied!','success'));};
            const spBtn=document.getElementById('docSpeakBtn');if(spBtn)spBtn.onclick=function(){speakText(translatedText,tgtLang);};
        }catch(err){clearInterval(iv);showToast('Error: '+err.message,'error');prog.style.display='none';}
        finally{translateBtn.disabled=false;translateBtn.style.opacity='1';translateBtn.style.cursor='pointer';}
    };
}

// =============================================================================
// TRANSLATION HISTORY PAGE
// =============================================================================
let historyState = {offset:0, limit:20, total:0, query:'', sourceLang:'', targetLang:''};

async function loadTranslationHistory(){
    console.log('[History] Loading translation history... Guest:', APP.isGuest);
    if(APP.isGuest){
        console.log('[History] User is guest, showing guest message');
        const list=document.getElementById('historyList');
        if(list)list.innerHTML='<div class="history-empty"><i class="fas fa-user-secret"></i><p>Login to see your translation history.</p></div>';
        const statsEl=document.getElementById('historyStats');
        if(statsEl)statsEl.classList.add('hidden');
        return;
    }
    const token=localStorage.getItem('lf_token');
    console.log('[History] Token in storage:', token ? 'Yes' : 'No');
    if(!token){
        console.log('[History] No token, showing login message');
        const list=document.getElementById('historyList');
        if(list)list.innerHTML='<div class="history-empty"><i class="fas fa-exclamation-circle"></i><p>Please login to view history.</p></div>';
        return;
    }
    const list=document.getElementById('historyList');
    if(list)list.innerHTML='<div class="history-empty"><i class="fas fa-spinner fa-spin" style="font-size:1.5rem"></i><p>Loading...</p></div>';
    try{
        const params=new URLSearchParams({
            limit: String(historyState.limit),
            offset: String(historyState.offset)
        });
        console.log('[History] Fetching history with params:', params.toString());
        const r=await fetch('/api/translation-history?'+params.toString(),{
            headers:{'Authorization':'Bearer '+token}
        });
        console.log('[History] API response status:', r.status);
        if(!r.ok){
            const errBody = await r.json().catch(()=>({}));
            throw new Error(errBody.detail||errBody.error||'Failed to load history ('+r.status+')');
        }
        const d=await r.json();
        console.log('[History] Response data:', d);
        if(!Array.isArray(d.results))throw new Error('Invalid response format: results is not an array');
        historyState.total=typeof d.total==='number'?d.total:0;
        console.log('[History] Found', d.results.length, 'results, total:', historyState.total);
        renderHistoryItems(d.results);
        updateHistoryPagination();
        const statsEl=document.getElementById('historyStats');
        if(statsEl){
            statsEl.classList.remove('hidden');
            const countEl=document.getElementById('historyCount');
            if(countEl)countEl.textContent=historyState.total+' translation'+(historyState.total!==1?'s':'');
        }
        console.log('[History] ✓ History loaded successfully');
    }catch(err){
        console.error('loadTranslationHistory error:',err);
        if(list)list.innerHTML='<div class="history-empty"><i class="fas fa-exclamation-circle"></i><p>Failed to load history: '+escHtml(err.message)+'</p></div>';
    }
}
async function searchHistory(){
    if(APP.isGuest){showToast('Login to use history search','warning');return;}
    const token=localStorage.getItem('lf_token');
    if(!token)return;
    historyState.query=(document.getElementById('historySearch').value||'').trim();
    historyState.sourceLang=document.getElementById('historySourceFilter').value||'';
    historyState.targetLang=document.getElementById('historyTargetFilter').value||'';
    historyState.offset=0;
    const list=document.getElementById('historyList');
    if(list)list.innerHTML='<div class="history-empty"><i class="fas fa-spinner fa-spin" style="font-size:1.5rem"></i><p>Searching...</p></div>';
    try{
        const body={limit:historyState.limit, offset:historyState.offset};
        if(historyState.query)body.query=historyState.query;
        if(historyState.sourceLang)body.source_lang=historyState.sourceLang;
        if(historyState.targetLang)body.target_lang=historyState.targetLang;
        const r=await fetch('/api/translation-history/search',{
            method:'POST',
            headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},
            body:JSON.stringify(body)
        });
        if(!r.ok){
            const errBody=await r.json().catch(()=>({}));
            throw new Error(errBody.detail||errBody.error||'Search failed ('+r.status+')');
        }
        const d=await r.json();
        if(!Array.isArray(d.results))throw new Error('Invalid response format');
        historyState.total=typeof d.total==='number'?d.total:0;
        renderHistoryItems(d.results);
        updateHistoryPagination();
        const statsEl=document.getElementById('historyStats');
        if(statsEl){
            statsEl.classList.remove('hidden');
            const countEl=document.getElementById('historyCount');
            if(countEl)countEl.textContent=historyState.total+' result'+(historyState.total!==1?'s':'');
        }
    }catch(err){
        console.error('searchHistory error:',err);
        if(list)list.innerHTML='<div class="history-empty"><i class="fas fa-exclamation-circle"></i><p>Search failed: '+escHtml(err.message)+'</p></div>';
    }
}

function renderHistoryItems(items){
    const list=document.getElementById('historyList');if(!list)return;
    if(!items||items.length===0){
        list.innerHTML='<div class="history-empty"><i class="fas fa-search"></i><p>No translations found.</p></div>';return;
    }
    list.innerHTML='';
    items.forEach(item=>{
        const srcName=getLanguageName(item.source_lang)||item.source_lang||'?';
        const tgtName=getLanguageName(item.target_lang)||item.target_lang||'?';
        const date=item.created_at?new Date(item.created_at).toLocaleString():'';
        const div=document.createElement('div');
        div.className='history-item';
        div.innerHTML=
            '<div class="history-item-header">'
                +'<div class="history-langs">'
                    +'<span class="history-lang-badge">'+escHtml(srcName)+'</span>'
                    +'<i class="fas fa-arrow-right history-arrow"></i>'
                    +'<span class="history-lang-badge">'+escHtml(tgtName)+'</span>'
                +'</div>'
                +'<span class="history-time">'+escHtml(date)+'</span>'
            +'</div>'
            +'<div class="history-texts">'
                +'<div class="history-text-box">'
                    +'<div class="history-text-label">Original</div>'
                    +'<div class="history-text-content">'+escHtml(item.source_text||'')+'</div>'
                +'</div>'
                +'<div class="history-text-box">'
                    +'<div class="history-text-label">Translation</div>'
                    +'<div class="history-text-content">'+escHtml(item.translated_text||'')+'</div>'
                +'</div>'
            +'</div>'
            +'<div class="history-item-actions">'
                +'<button class="btn btn-outline btn-small history-copy-btn"><i class="fas fa-copy"></i> Copy</button>'
                +'<button class="btn btn-outline btn-small history-speak-btn"><i class="fas fa-volume-up"></i> Speak</button>'
            +'</div>';

        // Safe event listeners — no inline onclick string interpolation
        const translatedText = item.translated_text || '';
        const targetLang = item.target_lang || 'en';

        div.querySelector('.history-copy-btn').addEventListener('click', function(){
            navigator.clipboard.writeText(translatedText)
                .then(()=>showToast('Copied!','success'))
                .catch(()=>showToast('Copy failed','error'));
        });

        div.querySelector('.history-speak-btn').addEventListener('click', function(){
            speakText(translatedText, targetLang);
        });

        list.appendChild(div);
    });
}
function updateHistoryPagination(){
    const pag=document.getElementById('historyPagination');if(!pag)return;
    if(historyState.total>historyState.limit){pag.classList.remove('hidden');}else{pag.classList.add('hidden');return;}
    const page=Math.floor(historyState.offset/historyState.limit)+1;const totalPages=Math.ceil(historyState.total/historyState.limit);
    const info=document.getElementById('historyPageInfo');if(info)info.textContent='Page '+page+' of '+totalPages;
    const prev=document.getElementById('historyPrevBtn');const next=document.getElementById('historyNextBtn');
    if(prev)prev.disabled=historyState.offset===0;if(next)next.disabled=historyState.offset+historyState.limit>=historyState.total;
}
function initHistoryPage(){
    const searchBtn=document.getElementById('searchHistoryBtn');if(searchBtn)searchBtn.onclick=searchHistory;
    const searchInput=document.getElementById('historySearch');if(searchInput)searchInput.onkeydown=function(e){if(e.key==='Enter')searchHistory();};
    const prevBtn=document.getElementById('historyPrevBtn');
    if(prevBtn)prevBtn.onclick=function(){
        historyState.offset=Math.max(0,historyState.offset-historyState.limit);
        if(historyState.query||historyState.sourceLang||historyState.targetLang)searchHistory();else loadTranslationHistory();
    };
    const nextBtn=document.getElementById('historyNextBtn');
    if(nextBtn)nextBtn.onclick=function(){
        historyState.offset+=historyState.limit;
        if(historyState.query||historyState.sourceLang||historyState.targetLang)searchHistory();else loadTranslationHistory();
    };
    const clearBtn=document.getElementById('clearHistoryBtn');
    if(clearBtn)clearBtn.onclick=async function(){
        if(APP.isGuest){showToast('Login to clear history','warning');return;}
        if(!confirm('Clear all translation history? This cannot be undone.'))return;
        const token=localStorage.getItem('lf_token');if(!token)return;
        try{
            const r=await fetch('/api/translation-history',{method:'DELETE',headers:{'Authorization':'Bearer '+token}});
            if(r.ok){showToast('History cleared','success');historyState.offset=0;loadTranslationHistory();}
            else showToast('Failed to clear history','error');
        }catch(_){showToast('Network error','error');}
    };
    ['historySourceFilter','historyTargetFilter'].forEach(id=>{const el=document.getElementById(id);if(el)el.onchange=searchHistory;});
}

// =============================================================================
// MEETING ROOM — GOOGLE MEET STYLE (FULLY FIXED)
// =============================================================================
let meetState = null;
const ICE_CONFIG = {iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}]};

function initMeetingRoom(){
    const setupParent=document.getElementById('meetingSetup');if(!setupParent)return;
    const room=document.getElementById('meetingRoom');if(room&&!originalMeetingRoomHTML)originalMeetingRoomHTML=room.innerHTML;

    meetState={
        active:false,code:'',timer:null,seconds:0,micOn:true,camOn:true,captionsOn:false,chatOpen:false,
        myName:'You',myLang:'en',displayLang:'en',localStream:null,screenStream:null,socket:null,peers:{},mySid:null,
        recognition:null,_captionRestartTimer:null,_mediaRecorder:null,_audioChunks:[],_chunkTimer:null,
        audioContext:null,audioInterval:null,spotlightId:null,
    };

    window.copyMeetingCode=function(){if(meetState&&meetState.code)navigator.clipboard.writeText(meetState.code).then(()=>showToast('Code copied!','success'));};

    setupParent.addEventListener('click',function(e){
        const createBtn=e.target.closest('#createMeetingBtn');const joinBtn=e.target.closest('#joinMeetingBtn');
        if(createBtn){
            meetState.myName=(document.getElementById('meetingCreateName').value||'').trim()||'You';
            meetState.myLang=document.getElementById('meetingCreateLang').value||'en';
            meetState.code=generateCode();startMeeting();
        }else if(joinBtn){
            const code=(document.getElementById('meetingCode').value||'').trim();
            if(!code){showToast('Please enter a meeting code','warning');return;}
            meetState.myName=(document.getElementById('meetingJoinName').value||'').trim()||'You';
            meetState.myLang=document.getElementById('meetingJoinLang').value||'en';
            meetState.code=code.toUpperCase();startMeeting();
        }
    });

    async function startMeeting(){
        document.getElementById('meetingSetup').classList.add('hidden');document.getElementById('meetingRoom').classList.remove('hidden');
        meetState.active=true;meetState.seconds=0;
        meetState.timer=setInterval(function(){meetState.seconds++;const el=document.getElementById('meetingDuration');if(el)el.textContent=formatTime(meetState.seconds);},1000);
        buildMeetingUI();

        // Get camera + mic with fallbacks
        let stream=null;
        const constraints=[
            {video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:{echoCancellation:true,noiseSuppression:true}},
            {video:true,audio:true},{video:false,audio:true}
        ];
        for(const c of constraints){try{stream=await navigator.mediaDevices.getUserMedia(c);break;}catch(e){}}
        meetState.localStream=stream;
        if(stream)attachGridVideo('local',stream,true);
        else showToast('Camera/mic unavailable — no local preview','warning');
        connectSocket();
        showToast('Meeting started! Code: '+meetState.code,'success');
    }

    function buildMeetingUI(){
        const room=document.getElementById('meetingRoom');if(!room)return;
        room.style.cssText='position:fixed;inset:0;z-index:9999;background:#0d1117;display:flex;flex-direction:column;overflow:hidden';
        room.innerHTML='';

        // Header
        const header=document.createElement('div');
        header.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:8px 16px;background:rgba(0,0,0,0.7);flex-shrink:0;z-index:10;gap:8px;flex-wrap:wrap;backdrop-filter:blur(8px)';
        header.innerHTML='<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span style="font-weight:700;font-size:1rem;color:#fff"><i class="fas fa-language" style="color:#6366f1;margin-right:6px"></i>Vox Connect</span><span id="meetingCodeDisplay" style="background:rgba(99,102,241,0.2);border:1px solid #6366f1;color:#818cf8;padding:4px 10px;border-radius:6px;font-family:monospace;font-size:0.88rem">'+meetState.code+'</span><button onclick="window.copyMeetingCode()" style="background:none;border:1px solid rgba(255,255,255,0.2);color:#94a3b8;border-radius:6px;padding:3px 9px;cursor:pointer;font-size:0.8rem"><i class="fas fa-copy"></i></button><span id="participantBadge" style="background:rgba(16,185,129,0.15);border:1px solid #10b981;color:#34d399;padding:3px 10px;border-radius:20px;font-size:0.78rem"><i class="fas fa-users"></i> <span id="participantCount">1</span></span></div><div style="display:flex;align-items:center;gap:10px"><span style="background:rgba(239,68,68,0.1);border:1px solid #ef4444;color:#ef4444;padding:3px 10px;border-radius:20px;font-size:0.78rem"><i class="fas fa-circle" style="font-size:0.45rem;animation:pulse 1s infinite"></i> LIVE</span><span id="meetingDuration" style="color:#94a3b8;font-family:monospace;font-size:0.9rem">00:00:00</span></div>';
        room.appendChild(header);

        // Grid container
        const grid=document.createElement('div');
        grid.id='meetingGridContainer';
        grid.style.cssText='flex:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;padding:10px;background:#0d1117;overflow:auto;align-content:start;padding-bottom:80px';
        room.appendChild(grid);

        // Captions bar
        const captionsBar=document.createElement('div');
        captionsBar.id='captionsBar';
        captionsBar.style.cssText='position:fixed;bottom:76px;left:10px;right:10px;background:rgba(8,12,24,0.94);padding:10px 14px 12px;max-height:28vh;overflow-y:auto;font-size:0.9rem;backdrop-filter:blur(8px);border-radius:12px;border:1px solid rgba(99,102,241,0.28);z-index:50;word-break:break-word;display:none';
        room.appendChild(captionsBar);

        // Caption language bar
        const captionLangBar=document.createElement('div');
        captionLangBar.id='captionLangBar';
        captionLangBar.style.cssText='position:fixed;bottom:126px;left:10px;z-index:51;display:none;align-items:center;gap:8px;background:rgba(0,0,0,0.7);padding:5px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);font-size:0.82rem;color:#94a3b8';
        captionLangBar.innerHTML='<i class="fas fa-language" style="color:#6366f1"></i> My language: <select id="captionLang" style="background:#1e293b;border:1px solid #334155;color:#f1f5f9;border-radius:4px;padding:3px 8px;font-size:0.8rem"></select>';
        room.appendChild(captionLangBar);

        // Chat sidebar
        const chatSidebar=document.createElement('div');
        chatSidebar.id='chatSidebar';
        chatSidebar.style.cssText='position:fixed;right:0;top:0;width:300px;height:calc(100% - 70px);background:#1e293b;border-left:1px solid #334155;display:none;flex-direction:column;z-index:9998';
        chatSidebar.innerHTML='<div style="padding:12px 16px;border-bottom:1px solid #334155;display:flex;justify-content:space-between;align-items:center"><h4 style="margin:0;color:#f1f5f9;font-size:0.92rem"><i class="fas fa-comments" style="color:#6366f1;margin-right:8px"></i>Chat</h4><button id="closeChatBtn" style="background:none;border:none;color:#64748b;font-size:1.1rem;cursor:pointer"><i class="fas fa-times"></i></button></div><div id="chatMessages" style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px"></div><div style="padding:10px 12px;border-top:1px solid #334155;display:flex;gap:8px"><input id="chatInput" type="text" placeholder="Type a message..." style="flex:1;padding:9px 12px;background:#0f172a;border:1px solid #334155;border-radius:8px;color:#f1f5f9;font-size:0.88rem;outline:none"><button id="sendChatBtn" style="background:#6366f1;border:none;color:#fff;padding:9px 12px;border-radius:8px;cursor:pointer"><i class="fas fa-paper-plane"></i></button></div>';
        room.appendChild(chatSidebar);

        // Controls
        const controls=document.createElement('div');
        controls.id='meetingControls';
        controls.style.cssText='display:flex;justify-content:center;align-items:center;gap:10px;padding:11px 16px;background:rgba(0,0,0,0.88);flex-shrink:0;flex-wrap:wrap;z-index:10;position:fixed;bottom:0;left:0;right:0;backdrop-filter:blur(8px)';
        controls.innerHTML='<button id="toggleMicBtn" class="control-btn" title="Toggle Mic"><i class="fas fa-microphone"></i></button><button id="toggleCamBtn" class="control-btn" title="Toggle Camera"><i class="fas fa-video"></i></button><button id="shareScreenBtn" class="control-btn" title="Share Screen"><i class="fas fa-desktop"></i></button><button id="toggleCaptionsBtn" class="control-btn" title="Live Captions"><i class="fas fa-closed-captioning"></i></button><button id="toggleChatBtn" class="control-btn" title="Chat"><i class="fas fa-comment"></i></button><button id="leaveMeetingBtn" style="width:50px;height:50px;border-radius:50%;border:none;background:#ef4444;color:#fff;font-size:1.05rem;cursor:pointer;display:flex;align-items:center;justify-content:center" title="Leave"><i class="fas fa-phone-slash"></i></button>';
        room.appendChild(controls);

        // Populate caption lang selector
        const captionLangSel=document.getElementById('captionLang');
        if(captionLangSel){
            captionLangSel.innerHTML='';
            LANGUAGES.forEach(l=>{const o=document.createElement('option');o.value=l.code;o.textContent=l.name;captionLangSel.appendChild(o);});
            meetState.displayLang=meetState.myLang;  // Initialize display lang to speaker lang
            captionLangSel.value=meetState.displayLang;
            captionLangSel.onchange=function(){
                meetState.displayLang=captionLangSel.value;
                if(meetState.socket&&meetState.socket.connected){meetState.socket.emit('participant-state',{room_code:meetState.code,mic_on:meetState.micOn,cam_on:meetState.camOn,lang:captionLangSel.value});}
            };
        }

        // Add local video tile
        addGridTile('local',meetState.myName+' (You)',meetState.myLang,true);
        wireControls();
    }

    function addGridTile(id,name,lang,isSelf){
        const container=document.getElementById('meetingGridContainer');if(!container)return;
        if(document.getElementById('grid_'+id))return;
        const tile=document.createElement('div');
        tile.id='grid_'+id;
        tile.style.cssText='position:relative;background:#1e293b;border-radius:12px;overflow:hidden;aspect-ratio:16/9;border:2px solid transparent;transition:border-color 0.3s';
        const initial=(name||'?').charAt(0).toUpperCase();
        tile.innerHTML='<video id="gridvid_'+id+'" autoplay playsinline '+(isSelf?'muted':'')+' style="width:100%;height:100%;object-fit:cover;'+(isSelf?'transform:scaleX(-1)':'')+';display:block"></video><div id="gridavatar_'+id+'" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#1e293b"><div style="width:60px;height:60px;background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:1.5rem">'+initial+'</div></div><div style="position:absolute;bottom:8px;left:8px;font-size:0.82rem;background:rgba(0,0,0,0.72);color:#fff;padding:5px 10px;border-radius:6px;font-weight:600;max-width:88%">'+escHtml(name)+'</div><div id="micind_'+id+'" style="position:absolute;top:8px;left:8px;width:26px;height:26px;border-radius:50%;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;color:#4ade80"><i class="fas fa-microphone" style="font-size:0.65rem"></i></div><div id="speaker_'+id+'" style="position:absolute;inset:0;border:2px solid transparent;border-radius:12px;pointer-events:none;transition:border-color 0.3s"></div>';
        container.appendChild(tile);
    }

    function removeGridTile(id){const el=document.getElementById('grid_'+id);if(el)el.remove();}

    function attachGridVideo(id,stream,isSelf){
        if(!stream)return;
        let video=document.getElementById('gridvid_'+id);
        if(!video){
            addGridTile(id,isSelf?(meetState.myName+' (You)'):(meetState.peers[id]?meetState.peers[id].name:'Peer'),'en',isSelf);
            video=document.getElementById('gridvid_'+id);
        }
        if(!video)return;
        if(video.srcObject===stream){if(video.paused)video.play().catch(()=>{});return;}
        video.setAttribute('playsinline','');video.setAttribute('autoplay','');
        video.muted=isSelf;
        if(isSelf)video.style.transform='scaleX(-1)';else video.style.transform='none';
        video.srcObject=stream;
        const avatar=document.getElementById('gridavatar_'+id);
        const doPlay=()=>{const p=video.play();if(p&&p.then)p.then(()=>{if(avatar)avatar.style.opacity='0';}).catch(()=>{video.muted=true;video.play().then(()=>{if(avatar)avatar.style.opacity='0';setTimeout(()=>{video.muted=isSelf;},200);}).catch(()=>{});});else{if(avatar)avatar.style.opacity='0';}};
        if(video.readyState>=2)doPlay();else video.onloadedmetadata=function(){video.onloadedmetadata=null;doPlay();};
    }

    // Socket.IO
    function connectSocket(){
        if(typeof io==='undefined'){showToast('Socket.IO not loaded — captions work locally only','warning');return;}
        try{
            meetState.socket=io({transports:['websocket','polling'],reconnection:true,reconnectionAttempts:Infinity,reconnectionDelay:1000,timeout:20000});
            const socket=meetState.socket;

            socket.on('connect',()=>{
                meetState.mySid=socket.id;
                socket.emit('join-meeting',{room_code:meetState.code,name:meetState.myName,lang:meetState.myLang,user_id:APP.isGuest?null:(APP.user?APP.user.id:null)});
                if(meetState.captionsOn&&!meetState.recognition&&!meetState._mediaRecorder)startCaptions();
            });

            socket.on('meeting-joined',async(data)=>{
                updateParticipantCount(data.participant_count);
                for(const peer of(data.participants||[]))await createPeerConnection(peer.sid,peer.name,peer.lang,true);
            });

            socket.on('participant-joined',async(data)=>{
                showToast(data.name+' joined','info');updateParticipantCount(data.participant_count);
                await createPeerConnection(data.sid,data.name,data.lang,false);
            });

            socket.on('participant-left',(data)=>{
                showToast(data.name+' left','info');updateParticipantCount(data.participant_count);removePeer(data.sid);
            });

            socket.on('webrtc-offer',async(data)=>{
                let pi=meetState.peers[data.from_sid];if(!pi)pi=await createPeerConnection(data.from_sid,data.from_name||'Peer','en',false);
                await pi.pc.setRemoteDescription(new RTCSessionDescription(data.offer));
                const answer=await pi.pc.createAnswer();await pi.pc.setLocalDescription(answer);
                socket.emit('webrtc-answer',{target:data.from_sid,answer});
            });

            socket.on('webrtc-answer',async(data)=>{const pi=meetState.peers[data.from_sid];if(pi)await pi.pc.setRemoteDescription(new RTCSessionDescription(data.answer));});

            socket.on('webrtc-ice-candidate',async(data)=>{
                const pi=meetState.peers[data.from_sid];
                if(pi&&data.candidate){try{await pi.pc.addIceCandidate(new RTCIceCandidate(data.candidate));}catch(e){}}
            });

            socket.on('caption-received',(data)=>{
                if(!meetState.captionsOn)return;
                const original=data.original||'';
                const translated=data.translated||original;
                const speaker=data.speaker_name||'?';
                if(!original.trim())return;
                if(data.is_self){
                    const bar=document.getElementById('captionsBar');
                    const pending=bar?bar.querySelector('.caption-pending'):null;
                    if(pending)resolveCaption(original,translated,speaker);
                    else appendCaption(speaker,original,translated,true,false);
                }else{
                    appendCaption(speaker,original,translated,false,false);
                }
                // Show in global subtitle bar (Google Meet style from reference MeetingRoom.tsx)
                showGlobalSubtitle(original,translated,speaker);
            });

            socket.on('chat-message-received',(data)=>{
                const msg=data.message||'';
                const translated=data.translated||msg;
                const ts=data.timestamp||new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
                if(data.is_self){
                    const chatDiv=document.getElementById('chatMessages');
                    const pending=chatDiv?chatDiv.querySelector('.chat-pending'):null;
                    if(pending)resolveChatMessage(msg,translated);
                    else appendChatMessage(data.sender_name,msg,translated,ts,true,false);
                }else{
                    // Server already translated for this peer's lang
                    appendChatMessage(data.sender_name,msg,translated!==msg?translated:null,ts,false,false);
                }
                if(!data.is_self&&meetState.chatOpen===false){
                    const badge=document.getElementById('chatUnreadBadge');
                    if(badge){const n=parseInt(badge.textContent||'0')+1;badge.textContent=n;badge.style.display='flex';}
                }
            });

            socket.on('participant-state-changed',(data)=>{
                const pi=meetState.peers[data.sid];if(pi&&data.lang)pi.lang=data.lang;
                const micInd=document.getElementById('micind_'+data.sid);
                if(micInd)micInd.innerHTML='<i class="fas fa-microphone'+(data.mic_on?'':'-slash')+'" style="font-size:0.6rem;color:'+(data.mic_on?'#4ade80':'#ef4444')+'"></i>';
            });

            socket.on('disconnect',()=>showToast('Disconnected from server','warning'));
        }catch(e){console.error('Socket error:',e);showToast('Connection error: '+e.message,'error');}
    }

    async function createPeerConnection(peerSid,peerName,peerLang,createOffer){
        if(meetState.peers[peerSid])return meetState.peers[peerSid];
        const pc=new RTCPeerConnection(ICE_CONFIG);
        const pi={pc,name:peerName,lang:peerLang,sid:peerSid,stream:null};
        meetState.peers[peerSid]=pi;
        if(meetState.localStream)meetState.localStream.getTracks().forEach(t=>pc.addTrack(t,meetState.localStream));
        pc.ontrack=function(ev){
            const stream=ev.streams[0];pi.stream=stream;
            setTimeout(()=>{attachGridVideo(peerSid,stream,false);},300);
        };
        pc.onicecandidate=function(ev){if(ev.candidate&&meetState.socket)meetState.socket.emit('webrtc-ice-candidate',{target:peerSid,candidate:ev.candidate});};
        if(createOffer){
            const offer=await pc.createOffer({offerToReceiveAudio:true,offerToReceiveVideo:true});
            await pc.setLocalDescription(offer);
            if(meetState.socket)meetState.socket.emit('webrtc-offer',{target:peerSid,offer,from_name:meetState.myName});
        }
        return pi;
    }

    function removePeer(sid){
        const pi=meetState.peers[sid];if(pi){try{pi.pc.close();}catch(e){}}
        delete meetState.peers[sid];removeGridTile(sid);updateParticipantCount(Object.keys(meetState.peers).length+1);
    }

    function updateParticipantCount(count){const el=document.getElementById('participantCount');if(el)el.textContent=count;}

    function wireControls(){
        const micBtn=document.getElementById('toggleMicBtn');
        if(micBtn)micBtn.onclick=function(){
            meetState.micOn=!meetState.micOn;
            if(meetState.localStream)meetState.localStream.getAudioTracks().forEach(t=>t.enabled=meetState.micOn);
            micBtn.style.background=meetState.micOn?'rgba(255,255,255,0.1)':'#ef4444';
            micBtn.innerHTML='<i class="fas fa-microphone'+(meetState.micOn?'':'-slash')+'"></i>';
            if(meetState.captionsOn){if(!meetState.micOn)stopWebSpeechOnly();else startCaptions();}
            if(meetState.socket)meetState.socket.emit('participant-state',{room_code:meetState.code,mic_on:meetState.micOn,cam_on:meetState.camOn,lang:meetState.myLang});
        };

        const camBtn=document.getElementById('toggleCamBtn');
        if(camBtn)camBtn.onclick=function(){
            meetState.camOn=!meetState.camOn;
            if(meetState.localStream)meetState.localStream.getVideoTracks().forEach(t=>t.enabled=meetState.camOn);
            camBtn.style.background=meetState.camOn?'rgba(255,255,255,0.1)':'#ef4444';
            camBtn.innerHTML='<i class="fas fa-video'+(meetState.camOn?'':'-slash')+'"></i>';
            if(meetState.socket)meetState.socket.emit('participant-state',{room_code:meetState.code,mic_on:meetState.micOn,cam_on:meetState.camOn});
        };

        const screenBtn=document.getElementById('shareScreenBtn');
        if(screenBtn)screenBtn.onclick=async function(){
            try{
                if(meetState.screenStream){meetState.screenStream.getTracks().forEach(t=>t.stop());meetState.screenStream=null;screenBtn.style.background='rgba(255,255,255,0.1)';return;}
                const ss=await navigator.mediaDevices.getDisplayMedia({video:{cursor:'always'},audio:true});
                meetState.screenStream=ss;screenBtn.style.background='#6366f1';
                const st=ss.getVideoTracks()[0];
                Object.values(meetState.peers).forEach(p=>{const s=p.pc.getSenders().find(s=>s.track&&s.track.kind==='video');if(s)s.replaceTrack(st);});
                st.onended=function(){meetState.screenStream=null;screenBtn.style.background='rgba(255,255,255,0.1)';if(meetState.localStream){const vt=meetState.localStream.getVideoTracks()[0];if(vt)Object.values(meetState.peers).forEach(p=>{const s=p.pc.getSenders().find(s=>s.track&&s.track.kind==='video');if(s)s.replaceTrack(vt);});}};
                showToast('Screen sharing started','success');
            }catch(e){showToast('Screen share cancelled','info');}
        };

        const captionsBtn=document.getElementById('toggleCaptionsBtn');
        if(captionsBtn)captionsBtn.onclick=function(){
            meetState.captionsOn=!meetState.captionsOn;
            captionsBtn.style.background=meetState.captionsOn?'#6366f1':'rgba(255,255,255,0.1)';
            const bar=document.getElementById('captionsBar');const langBar=document.getElementById('captionLangBar');
            if(bar){bar.style.display=meetState.captionsOn?'block':'none';}
            if(langBar){langBar.style.display=meetState.captionsOn?'flex':'none';}
            if(meetState.captionsOn)startCaptions();else stopCaptions();
        };

        const chatBtn=document.getElementById('toggleChatBtn');
        if(chatBtn)chatBtn.onclick=function(){
            meetState.chatOpen=!meetState.chatOpen;
            const cs=document.getElementById('chatSidebar');if(cs)cs.style.display=meetState.chatOpen?'flex':'none';
            chatBtn.style.background=meetState.chatOpen?'#6366f1':'rgba(255,255,255,0.1)';
            if(meetState.chatOpen){const badge=document.getElementById('chatUnreadBadge');if(badge){badge.style.display='none';badge.textContent='0';}}
        };

        const closeChatBtn=document.getElementById('closeChatBtn');
        if(closeChatBtn)closeChatBtn.onclick=function(){meetState.chatOpen=false;const cs=document.getElementById('chatSidebar');if(cs)cs.style.display='none';const cb=document.getElementById('toggleChatBtn');if(cb)cb.style.background='rgba(255,255,255,0.1)';};

        const sendBtn=document.getElementById('sendChatBtn');if(sendBtn)sendBtn.onclick=sendChat;
        const chatInput=document.getElementById('chatInput');if(chatInput)chatInput.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat();}};

        const leaveBtn=document.getElementById('leaveMeetingBtn');if(leaveBtn)leaveBtn.onclick=leaveMeeting;
    }

    // Caption dispatch — FIXED: use proper source and display languages
    function dispatchTranscript(spoken){
        if(!spoken||!spoken.trim())return;
        const sourceLang=meetState.myLang||'en';
        const displayLang=meetState.displayLang||sourceLang;
        appendCaption(meetState.myName,spoken,null,true,true);
        if(meetState.socket&&meetState.socket.connected){
            // Backend translates to each participant's preferred language
            meetState.socket.emit('caption-broadcast',{room_code:meetState.code,text:spoken,source_lang:sourceLang,speaker_name:meetState.myName});
        }else{
            // Fallback: translate to user's display language
            if(sourceLang===displayLang){
                resolveCaption(spoken,spoken);
            }else{
                translateText(spoken,sourceLang,displayLang).then(t=>resolveCaption(spoken,t||spoken)).catch(()=>resolveCaption(spoken,spoken));
            }
        }
    }

    function resolveCaption(original,translated,speakerName){
        const bar=document.getElementById('captionsBar');if(!bar)return;
        const pending=bar.querySelector('.caption-pending');
        if(!pending)return;
        pending.classList.remove('caption-pending');
        const tRow=pending.querySelector('.caption-translation-row');
        if(tRow){
            if(translated&&translated!==original){tRow.style.color='#10b981';tRow.innerHTML='<i class="fas fa-language" style="font-size:0.65rem;margin-right:4px"></i>'+escHtml(translated);}
            else{tRow.style.display='none';}
        }
    }

    function resolveChatMessage(original,translated){
        const chatDiv=document.getElementById('chatMessages');if(!chatDiv)return;
        const pending=chatDiv.querySelector('.chat-pending');if(!pending)return;
        pending.classList.remove('chat-pending');
        const tEl=pending.querySelector('.chat-translation');if(!tEl)return;
        if(translated&&translated!==original){tEl.style.color='#34d399';tEl.innerHTML='<i class="fas fa-language" style="margin-right:4px"></i>'+escHtml(translated);}
        else{tEl.style.display='none';}
    }

    function appendCaption(speakerName,original,translated,isSelf,pending){
        const bar=document.getElementById('captionsBar');if(!bar)return;
        const time=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
        const line=document.createElement('div');
        line.className='caption-line '+(isSelf?'caption-self':'caption-other')+(pending?' caption-pending':'');
        let transHTML='';
        if(pending){transHTML='<div class="caption-translation-row" style="font-size:0.8rem;color:#64748b;margin-top:3px"><i class="fas fa-circle-notch fa-spin" style="font-size:0.6rem;margin-right:5px;color:#6366f1"></i><em>translating...</em></div>';}
        else if(translated&&translated!==original){transHTML='<div class="caption-translation-row" style="font-size:0.88rem;color:#10b981;font-weight:600;margin-top:3px"><i class="fas fa-language" style="font-size:0.65rem;margin-right:4px"></i>'+escHtml(translated)+'</div>';}
        line.innerHTML='<div style="font-size:0.7rem;color:#475569;margin-bottom:2px"><span style="font-weight:700;color:'+(isSelf?'#818cf8':'#94a3b8')+'">'+escHtml(speakerName)+'</span> · '+time+'</div><div style="font-size:0.82rem;color:#94a3b8;font-style:italic">'+escHtml(original)+'</div>'+transHTML;
        bar.appendChild(line);
        bar.scrollTop=bar.scrollHeight;
        const all=bar.querySelectorAll('.caption-line');if(all.length>40)for(let i=0;i<all.length-40;i++)all[i].remove();
    }

    function appendChatMessage(senderName,message,translated,timestamp,isSelf,pending){
        const chatDiv=document.getElementById('chatMessages');if(!chatDiv)return;
        const bubble=document.createElement('div');
        if(pending)bubble.classList.add('chat-pending');
        bubble.style.cssText='padding:9px 12px;border-radius:10px;margin-bottom:6px;'+(isSelf?'background:rgba(99,102,241,0.18);border:1px solid rgba(99,102,241,0.3);margin-left:auto;':'background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);')+'max-width:92%;word-break:break-word';
        let transHTML='';
        if(pending){transHTML='<div class="chat-translation" style="font-size:0.78rem;color:#64748b;margin-top:4px;border-top:1px solid rgba(255,255,255,0.08);padding-top:4px"><i class="fas fa-circle-notch fa-spin" style="font-size:0.6rem;margin-right:4px;color:#6366f1"></i><em>translating...</em></div>';}
        else if(translated&&translated!==message){transHTML='<div class="chat-translation" style="font-size:0.78rem;color:#34d399;margin-top:4px;border-top:1px solid rgba(255,255,255,0.08);padding-top:4px"><i class="fas fa-language" style="margin-right:4px"></i>'+escHtml(translated)+'</div>';}
        bubble.innerHTML='<div style="display:flex;justify-content:space-between;font-size:0.7rem;color:#64748b;margin-bottom:4px"><span style="font-weight:700;color:'+(isSelf?'#818cf8':'#94a3b8')+'">'+escHtml(senderName)+'</span><span>'+(timestamp||'')+'</span></div><div style="font-size:0.88rem;color:#e2e8f0">'+escHtml(message)+'</div>'+transHTML;
        chatDiv.appendChild(bubble);chatDiv.scrollTop=chatDiv.scrollHeight;
    }

    function startWebSpeechCaptions(){
        let finalBuffer='',translateTimer=null,interimEl=null,errorCount=0;
        const _mob=isMobileBrowser();

        function buildAndStart(){
            if(!meetState.captionsOn)return;
            const rec=createRecognition();if(!rec){startMediaRecorderCaptions();return;}
            rec.lang=BCP47_MAP[meetState.myLang]||meetState.myLang;meetState.recognition=rec;
            rec.onstart=()=>{errorCount=0;};
            rec.onresult=(ev)=>{
                if(!meetState.micOn)return;
                let interim='';
                for(let i=ev.resultIndex;i<ev.results.length;i++){
                    const t=ev.results[i][0].transcript;
                    if(ev.results[i].isFinal){finalBuffer+=(finalBuffer?' ':'')+t.trim();clearTimeout(translateTimer);translateTimer=setTimeout(()=>{const sentence=finalBuffer.trim();finalBuffer='';if(interimEl){interimEl.remove();interimEl=null;}if(sentence)dispatchTranscript(sentence);},_mob?1500:800);}
                    else interim+=t;
                }
                const full=(finalBuffer+(interim?(finalBuffer?' ':'')+interim:'')).trim();
                if(full){
                    const bar=document.getElementById('captionsBar');if(!bar)return;
                    if(!interimEl){interimEl=document.createElement('div');interimEl.className='caption-interim';bar.appendChild(interimEl);}
                    interimEl.textContent='🎤 '+full;bar.scrollTop=bar.scrollHeight;
                }else if(interimEl){interimEl.remove();interimEl=null;}
            };
            rec.onerror=(e)=>{
                if(interimEl){interimEl.remove();interimEl=null;}
                if(e.error==='not-allowed'||e.error==='service-not-allowed'){showToast('Microphone blocked','error');stopCaptions();return;}
                if(e.error==='network'&&++errorCount<=5){clearTimeout(meetState._captionRestartTimer);meetState._captionRestartTimer=setTimeout(buildAndStart,1500);return;}
                if(e.error==='network'){showToast('Network error — trying fallback','warning');stopWebSpeechOnly();startMediaRecorderCaptions();}
            };
            rec.onend=()=>{
                if(interimEl){interimEl.remove();interimEl=null;}
                if(finalBuffer.trim()&&meetState.captionsOn){const sentence=finalBuffer.trim();finalBuffer='';dispatchTranscript(sentence);}
                if(!meetState.captionsOn)return;
                clearTimeout(meetState._captionRestartTimer);meetState._captionRestartTimer=setTimeout(buildAndStart,_mob?500:150);
            };
            try{if(meetState.micOn)rec.start();}catch(e){clearTimeout(meetState._captionRestartTimer);meetState._captionRestartTimer=setTimeout(buildAndStart,1000);}
        }
        buildAndStart();
    }

    function stopWebSpeechOnly(){clearTimeout(meetState._captionRestartTimer);if(meetState.recognition){try{meetState.recognition.stop();}catch(_){}meetState.recognition=null;}}

    function startMediaRecorderCaptions(){
        if(!meetState.localStream){stopCaptions();return;}
        const audioTrack=meetState.localStream.getAudioTracks()[0];if(!audioTrack){stopCaptions();return;}
        const as=new MediaStream([audioTrack]);
        const mt=['audio/webm;codecs=opus','audio/webm','audio/mp4',''].find(m=>!m||MediaRecorder.isTypeSupported(m))||'';
        let mr;try{mr=new MediaRecorder(as,mt?{mimeType:mt}:{});}catch(e){stopCaptions();return;}
        meetState._mediaRecorder=mr;meetState._audioChunks=[];
        mr.ondataavailable=(e)=>{if(e.data&&e.data.size>0)meetState._audioChunks.push(e.data);};
        const CHUNK_MS=3000;
        mr.onstop=async()=>{
            const chunks=meetState._audioChunks.splice(0);if(!chunks.length||!meetState.captionsOn||!meetState.micOn)return;
            const blob=new Blob(chunks,{type:mt||'audio/webm'});if(blob.size<500)return;
            try{const fd=new FormData();fd.append('audio',blob,'chunk.webm');fd.append('source_lang',meetState.myLang);fd.append('target_lang',meetState.myLang);const r=await fetch('/process_audio',{method:'POST',body:fd});if(r.ok){const d=await r.json();if(d.transcription)dispatchTranscript(d.transcription.trim());}}catch(e){}
            if(meetState.captionsOn&&meetState._mediaRecorder){try{meetState._mediaRecorder.start();}catch(_){}meetState._chunkTimer=setTimeout(()=>{if(meetState._mediaRecorder&&meetState._mediaRecorder.state==='recording')meetState._mediaRecorder.stop();},CHUNK_MS);}
        };
        try{mr.start();meetState._chunkTimer=setTimeout(()=>{if(mr.state==='recording')mr.stop();},CHUNK_MS);}catch(e){stopCaptions();}
    }

    function stopMediaRecorderOnly(){
        clearTimeout(meetState._chunkTimer);
        if(meetState._mediaRecorder){try{if(meetState._mediaRecorder.state!=='inactive')meetState._mediaRecorder.stop();}catch(_){}meetState._mediaRecorder=null;meetState._audioChunks=[];}
    }

    function startCaptions(){
        stopWebSpeechOnly();stopMediaRecorderOnly();
        if(hasSpeechRecognition())startWebSpeechCaptions();
        else if(meetState.localStream)startMediaRecorderCaptions();
        else{showToast('Speech recognition not available','warning');meetState.captionsOn=false;const btn=document.getElementById('toggleCaptionsBtn');if(btn)btn.style.background='rgba(255,255,255,0.1)';}
    }

    function stopCaptions(){
        meetState.captionsOn=false;clearTimeout(meetState._captionRestartTimer);
        stopWebSpeechOnly();stopMediaRecorderOnly();
        const bar=document.getElementById('captionsBar');if(bar){const im=bar.querySelector('.caption-interim');if(im)im.remove();}
    }

    async function sendChat(){
        const input=document.getElementById('chatInput');
        const msg=(input?input.value:'').trim();
        if(!msg)return;
        if(input)input.value='';
        const srcLang=meetState.myLang||'en';
        const displayLang=meetState.displayLang||srcLang;
        const ts=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
        if(meetState.socket&&meetState.socket.connected){
            // Backend translates to each participant's preferred language
            appendChatMessage(meetState.myName,msg,null,ts,true,true);
            meetState.socket.emit('chat-message',{room_code:meetState.code,message:msg,sender_name:meetState.myName,source_lang:srcLang});
        }else{
            // Fallback: translate to user's display language
            if(srcLang===displayLang){
                appendChatMessage(meetState.myName,msg,msg,ts,true,false);
            }else{
                const translated=await translateText(msg,srcLang,displayLang).catch(()=>msg);
                appendChatMessage(meetState.myName,msg,translated,ts,true,false);
            }
        }
    }


    // ── Global subtitle bar — ported from reference MeetingRoom.tsx ─────────
    // Shows bottom-center subtitle overlay: original + translated lines
    function showGlobalSubtitle(original,translated,speakerName){
        let bar=document.getElementById('globalSubtitleBar');
        if(!bar){
            bar=document.createElement('div');bar.id='globalSubtitleBar';
            bar.style.cssText='position:fixed;bottom:80px;left:50%;transform:translateX(-50%);z-index:45;pointer-events:none;max-width:680px;width:92%;display:none';
            const room=document.getElementById('meetingRoom');if(room)room.appendChild(bar);
        }
        if(!meetState.captionsOn){bar.style.display='none';return;}
        bar.style.display='block';
        bar.innerHTML='<div style="background:rgba(0,0,0,0.88);backdrop-filter:blur(8px);border-radius:12px;padding:12px 20px;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,0.5)">'
            +(speakerName?'<div style="font-size:0.7rem;color:#9AA0A6;margin-bottom:5px;font-weight:600">'+escHtml(speakerName)+'</div>':'')
            +(original?'<p style="color:#E8EAED;font-size:1rem;margin:0;line-height:1.5">'+escHtml(original)+'</p>':'')
            +(translated&&translated!==original?'<p style="color:#8AB4F8;font-size:1rem;margin:5px 0 0;font-weight:500;line-height:1.5">'+escHtml(translated)+'</p>':'')
            +'</div>';
        clearTimeout(bar._t);bar._t=setTimeout(()=>{bar.style.display='none';},5000);
    }

    function leaveMeeting(){
        if(meetState.timer)clearInterval(meetState.timer);if(meetState.audioInterval)clearInterval(meetState.audioInterval);
        stopCaptions();
        if(meetState.localStream)meetState.localStream.getTracks().forEach(t=>t.stop());
        if(meetState.screenStream)meetState.screenStream.getTracks().forEach(t=>t.stop());
        Object.values(meetState.peers).forEach(p=>{try{p.pc.close();}catch(e){}});meetState.peers={};
        if(meetState.socket){meetState.socket.emit('leave-meeting',{room_code:meetState.code});meetState.socket.disconnect();meetState.socket=null;}
        if(meetState.audioContext){try{meetState.audioContext.close();}catch(e){}}
        meetState.active=false;
        const room=document.getElementById('meetingRoom');
        if(room){room.style.cssText='';room.innerHTML=originalMeetingRoomHTML;}
        document.getElementById('meetingRoom').classList.add('hidden');document.getElementById('meetingSetup').classList.remove('hidden');
        showToast('Left meeting','info');
    }
}

// =============================================================================
// LET'S TALK — FIXED (removed Python f-string syntax, fixed all bugs)
// =============================================================================
function initLetsTalk(){
    const startBtn=document.getElementById('startTalkBtn');
    if(!startBtn){console.warn("[Let's Talk] startTalkBtn not found");return;}
    const setup=document.getElementById('talkSetup');const session=document.getElementById('talkSession');const convo=document.getElementById('conversationDisplay');
    const talkBtnA=document.getElementById('talkBtnA');const talkBtnB=document.getElementById('talkBtnB');
    const endBtn=document.getElementById('endTalkBtn');const clearBtn=document.getElementById('clearConversation');

    let personA={name:'Person A',lang:'en'},personB={name:'Person B',lang:'es'};
    let isListening=false,activeBtn=null,activeRecognition=null,finalBuffer='',translateTimer=null;

    function resetBtns(){
        isListening=false;activeBtn=null;
        [talkBtnA,talkBtnB].forEach(b=>{
            if(!b)return;
            b.classList.remove('recording','disabled');
            const icon=b.querySelector('.talk-btn-icon i');if(icon)icon.className='fas fa-microphone';
            const status=b.querySelector('.talk-btn-status');if(status)status.textContent='Click to Speak';
        });
    }

    function stopListeningNow(){
        if(activeRecognition){try{activeRecognition.stop();}catch(e){}activeRecognition=null;}
        clearTimeout(translateTimer);
    }

    startBtn.onclick=function(){
        try{
            personA.name=(document.getElementById('personAName').value||'').trim()||'Person A';
            personA.lang=document.getElementById('personALang').value||'en';
            personB.name=(document.getElementById('personBName').value||'').trim()||'Person B';
            personB.lang=document.getElementById('personBLang').value||'es';
            console.log("[Let's Talk] Starting: A="+personA.name+" ("+personA.lang+"), B="+personB.name+" ("+personB.lang+")");
            document.getElementById('talkPersonAName').textContent=personA.name;
            document.getElementById('talkPersonALang').textContent=getLanguageName(personA.lang);
            document.getElementById('talkPersonBName').textContent=personB.name;
            document.getElementById('talkPersonBLang').textContent=getLanguageName(personB.lang);
            document.getElementById('talkBtnAName').textContent=personA.name;
            document.getElementById('talkBtnALang').textContent=getLanguageName(personA.lang);
            document.getElementById('talkBtnBName').textContent=personB.name;
            document.getElementById('talkBtnBLang').textContent=getLanguageName(personB.lang);
            setup.classList.add('hidden');session.classList.remove('hidden');
            convo.innerHTML='<div class="convo-start"><i class="fas fa-comments"></i> Conversation started! Tap a button to speak.</div>';
            showToast('Conversation started!','success');
        }catch(e){console.error("[Let's Talk] Start error:",e);showToast('Error: '+e.message,'error');}
    };

    if(endBtn)endBtn.onclick=function(){stopListeningNow();resetBtns();setup.classList.remove('hidden');session.classList.add('hidden');showToast('Conversation ended','info');};
    if(clearBtn)clearBtn.onclick=function(){convo.innerHTML='<div class="convo-start"><i class="fas fa-comments"></i> Conversation cleared.</div>';showToast('Cleared','info');};

    function addBubble(speakerName,srcLang,tgtLang,cssClass,sentence,translated,isInterim){
        const time=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
        const bubble=document.createElement('div');
        bubble.className='conversation-bubble '+cssClass+(isInterim?' interim':'');
        if(isInterim){
            bubble.innerHTML='<div class="bubble-header"><span class="bubble-speaker">'+escHtml(speakerName)+'</span><span class="bubble-lang">🎤</span></div><div class="bubble-content"><div class="bubble-original interim-text">'+escHtml(sentence)+'</div></div>';
        }else{
            bubble.innerHTML='<div class="bubble-header"><span class="bubble-speaker">'+escHtml(speakerName)+'</span><span class="bubble-lang">('+escHtml(getLanguageName(srcLang))+')</span><span class="bubble-time">'+time+'</span></div><div class="bubble-content"><div class="bubble-original">"'+escHtml(sentence)+'"</div><div class="bubble-translation translating"><i class="fas fa-spinner fa-spin"></i> Translating...</div></div>';
        }
        convo.appendChild(bubble);convo.scrollTop=convo.scrollHeight;return bubble;
    }

    function startListening(srcLang,tgtLang,speakerName,cssClass,btn){
        const rec=createRecognition();
        if(!rec){showToast('Speech recognition not supported in this browser','error');resetBtns();return;}
        rec.lang=BCP47_MAP[srcLang]||srcLang;
        activeRecognition=rec;
        let interimBubble=null;
        const _mob=isMobileBrowser();

        rec.onresult=async function(ev){
            let interim='';
            for(let i=ev.resultIndex;i<ev.results.length;i++){
                const t=ev.results[i][0].transcript;
                if(ev.results[i].isFinal){
                    finalBuffer+=(finalBuffer?' ':'')+t.trim();
                    clearTimeout(translateTimer);
                    translateTimer=setTimeout(async()=>{
                        const sentence=finalBuffer.trim();finalBuffer='';
                        if(interimBubble){interimBubble.remove();interimBubble=null;}
                        if(!sentence)return;
                        const bubble=addBubble(speakerName,srcLang,tgtLang,cssClass,sentence,null,false);
                        try{
                            const translated=await translateText(sentence,srcLang,tgtLang);
                            const trDiv=bubble.querySelector('.bubble-translation');
                            if(trDiv){trDiv.innerHTML='<i class="fas fa-language"></i> '+escHtml(translated);trDiv.classList.remove('translating');trDiv.classList.add('translated');}
                            speakText(translated,tgtLang);
                        }catch(err){const trDiv=bubble.querySelector('.bubble-translation');if(trDiv)trDiv.innerHTML='Translation failed';}
                    },_mob?1500:800);
                }else{interim+=t;}
            }
            const fullText=(finalBuffer+(interim?(finalBuffer?' ':'')+interim:'')).trim();
            if(fullText){
                if(!interimBubble){interimBubble=addBubble(speakerName,srcLang,tgtLang,cssClass,fullText,null,true);}
                else{const it=interimBubble.querySelector('.interim-text');if(it)it.textContent=fullText;}
                convo.scrollTop=convo.scrollHeight;
            }else if(interimBubble){interimBubble.remove();interimBubble=null;}
        };

        rec.onerror=function(e){
            if(e.error==='not-allowed'){showToast('Microphone access denied','error');resetBtns();}
            else if(e.error==='no-speech'&&_mob&&isListening&&activeBtn===btn){setTimeout(()=>{if(activeBtn===btn&&isListening)startListening(srcLang,tgtLang,speakerName,cssClass,btn);},300);}
        };

        rec.onend=function(){
            if(interimBubble){interimBubble.remove();interimBubble=null;}
            // Flush buffer on end
            if(finalBuffer.trim()&&isListening){
                const sentence=finalBuffer.trim();finalBuffer='';
                const bubble=addBubble(speakerName,srcLang,tgtLang,cssClass,sentence,null,false);
                translateText(sentence,srcLang,tgtLang).then(translated=>{const trDiv=bubble.querySelector('.bubble-translation');if(trDiv){trDiv.innerHTML='<i class="fas fa-language"></i> '+escHtml(translated);trDiv.classList.remove('translating');trDiv.classList.add('translated');}speakText(translated,tgtLang);}).catch(()=>{});
            }
            if(activeBtn===btn&&isListening){setTimeout(()=>{if(activeBtn===btn&&isListening)startListening(srcLang,tgtLang,speakerName,cssClass,btn);},_mob?400:150);}
            else if(activeBtn===btn){resetBtns();}
        };

        try{rec.start();}catch(e){console.warn("[Let's Talk] start failed:",e);if(activeBtn===btn)resetBtns();}
    }

    if(talkBtnA)talkBtnA.onclick=function(){
        if(isListening&&activeBtn===talkBtnA){isListening=false;stopListeningNow();resetBtns();return;}
        if(isListening)return;
        isListening=true;activeBtn=talkBtnA;finalBuffer='';
        talkBtnA.classList.add('recording');talkBtnA.classList.remove('disabled');
        const icon=talkBtnA.querySelector('.talk-btn-icon i');if(icon)icon.className='fas fa-stop';
        const status=talkBtnA.querySelector('.talk-btn-status');if(status)status.textContent='Listening...';
        if(talkBtnB)talkBtnB.classList.add('disabled');
        startListening(personA.lang,personB.lang,personA.name,'person-a',talkBtnA);
    };

    if(talkBtnB)talkBtnB.onclick=function(){
        if(isListening&&activeBtn===talkBtnB){isListening=false;stopListeningNow();resetBtns();return;}
        if(isListening)return;
        isListening=true;activeBtn=talkBtnB;finalBuffer='';
        talkBtnB.classList.add('recording');talkBtnB.classList.remove('disabled');
        const icon=talkBtnB.querySelector('.talk-btn-icon i');if(icon)icon.className='fas fa-stop';
        const status=talkBtnB.querySelector('.talk-btn-status');if(status)status.textContent='Listening...';
        if(talkBtnA)talkBtnA.classList.add('disabled');
        startListening(personB.lang,personA.lang,personB.name,'person-b',talkBtnB);
    };
}

// =============================================================================
// SETTINGS
// =============================================================================
function initSettings(){
    const saveBtn=document.getElementById('saveProfileBtn');const changePwBtn=document.getElementById('changePasswordBtn');
    if(!saveBtn)return;
    if(APP.user){const fn=document.getElementById('settingsFullName');const pl=document.getElementById('settingsPreferredLang');if(fn)fn.value=APP.user.fullName||'';if(pl)pl.value=APP.user.preferredLanguage||'en';}
    const themeSelect=document.getElementById('themeSelect');if(themeSelect){themeSelect.value=currentTheme;themeSelect.onchange=function(){setTheme(themeSelect.value);};}
    saveBtn.onclick=async function(){
        const name=(document.getElementById('settingsFullName').value||'').trim();const lang=document.getElementById('settingsPreferredLang').value;
        const theme=themeSelect?themeSelect.value:currentTheme;
        if(APP.user&&!APP.isGuest){
            APP.user.fullName=name;APP.user.preferredLanguage=lang;
            const nameEl=document.getElementById('userName');if(nameEl)nameEl.textContent=name;
            const token=localStorage.getItem('lf_token');
            if(token){
                try{await fetch('/api/auth/update-profile',{method:'PUT',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({full_name:name,preferred_language:lang})});}catch(e){}
                if(theme)await setTheme(theme);
            }
        }
        showToast('Settings saved!','success');
    };
    if(changePwBtn)changePwBtn.onclick=async function(){
        const cur=document.getElementById('currentPassword').value;const np=document.getElementById('newPassword').value;const cp=document.getElementById('confirmNewPassword').value;
        if(!cur||!np||!cp){showToast('Fill all password fields','warning');return;}
        if(np!==cp){showToast('Passwords do not match','error');return;}
        if(np.length<6){showToast('Password must be 6+ characters','error');return;}
        if(APP.isGuest){showToast('Cannot change password as guest','warning');return;}
        const token=localStorage.getItem('lf_token');if(!token){showToast('Not authenticated','error');return;}
        try{
            const r=await fetch('/api/auth/change-password',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({current_password:cur,new_password:np})});
            const d=await r.json();
            if(r.ok&&(d.success||!d.error)){['currentPassword','newPassword','confirmNewPassword'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});showToast('Password changed!','success');}
            else{showToast(d.detail||d.error||'Wrong current password','error');}
        }catch(e){showToast('Network error','error');}
    };
}

// =============================================================================
// INIT
// =============================================================================
document.addEventListener('DOMContentLoaded',function(){
    initTheme();

    const meetRoom=document.getElementById('meetingRoom');if(meetRoom)originalMeetingRoomHTML=meetRoom.innerHTML;

    // Auth tabs
    $$('.auth-tab').forEach(tab=>{
        tab.onclick=function(e){
            e.preventDefault();
            $$('.auth-tab').forEach(t=>t.classList.remove('active'));tab.classList.add('active');
            $$('.auth-form').forEach(f=>f.classList.remove('active'));
            const form=document.getElementById(tab.dataset.tab+'Form');if(form)form.classList.add('active');
            clearErr('login');clearErr('signup');
        };
    });

    // FIX: Wire login/signup to button onclick (not form submit) to avoid reload issues
    const loginBtn=document.getElementById('loginSubmitBtn');if(loginBtn)loginBtn.onclick=function(e){e.preventDefault();e.stopPropagation();handleLogin();};
    const signupBtn=document.getElementById('signupSubmitBtn');if(signupBtn)signupBtn.onclick=function(e){e.preventDefault();e.stopPropagation();handleSignup();};

    // Enter key support in auth fields
    document.getElementById('loginEmail')&&document.getElementById('loginEmail').addEventListener('keydown',e=>{if(e.key==='Enter')handleLogin();});
    document.getElementById('loginPassword')&&document.getElementById('loginPassword').addEventListener('keydown',e=>{if(e.key==='Enter')handleLogin();});
    document.getElementById('signupConfirmPassword')&&document.getElementById('signupConfirmPassword').addEventListener('keydown',e=>{if(e.key==='Enter')handleSignup();});

    const guestBtn=document.getElementById('continueAsGuest');if(guestBtn)guestBtn.onclick=function(e){e.preventDefault();continueAsGuest();};
    const forgotLink=document.getElementById('forgotPasswordLink');if(forgotLink)forgotLink.onclick=function(e){e.preventDefault();handleForgotPassword(e);};

    // Password toggles
    $$('.toggle-password').forEach(btn=>{
        btn.onclick=function(e){
            e.preventDefault();const input=btn.previousElementSibling;const icon=btn.querySelector('i');
            if(input&&input.type==='password'){input.type='text';if(icon)icon.className='fas fa-eye-slash';}
            else if(input){input.type='password';if(icon)icon.className='fas fa-eye';}
        };
    });

    // Password strength
    const spw=document.getElementById('signupPassword');
    if(spw)spw.oninput=function(){
        const pw=spw.value;const bar=document.querySelector('.strength-bar');if(!bar)return;
        let s=0;if(pw.length>=6)s++;if(pw.length>=8)s++;if(/[A-Z]/.test(pw))s++;if(/[0-9]/.test(pw))s++;if(/[^A-Za-z0-9]/.test(pw))s++;
        bar.className='strength-bar';if(s<=1)bar.classList.add('weak');else if(s<=3)bar.classList.add('medium');else bar.classList.add('strong');
    };

    // Auth theme toggle
    const authToggle=document.getElementById('authThemeToggle');
    if(authToggle)authToggle.onclick=function(e){e.preventDefault();toggleThemeQuick();};

    // Nav links
    $$('.nav-link').forEach(link=>{link.onclick=function(e){e.preventDefault();navigateTo(link.dataset.page);};});

    // Sidebar
    const menuBtn=document.getElementById('menuToggle');if(menuBtn)menuBtn.onclick=function(){document.getElementById('sidebar').classList.add('open');};
    const closeBtn=document.getElementById('closeSidebar');if(closeBtn)closeBtn.onclick=function(){document.getElementById('sidebar').classList.remove('open');};
    const logBtn=document.getElementById('logoutBtn');if(logBtn)logBtn.onclick=logout;

    // Close sidebar on outside click (mobile)
    document.addEventListener('click',function(e){
        const sidebar=document.getElementById('sidebar');if(!sidebar)return;
        if(sidebar.classList.contains('open')&&!sidebar.contains(e.target)&&!e.target.closest('#menuToggle'))sidebar.classList.remove('open');
    });

    populateLanguageSelectors();
    initMicrophone();
    initTextTranslation();
    initAudioTranslation();
    initVideoTranslation();
    initDocumentTranslation();
    initMeetingRoom();
    initLetsTalk();
    initSettings();
    initHistoryPage();

    if(window.speechSynthesis){window.speechSynthesis.onvoiceschanged=function(){window.speechSynthesis.getVoices();};window.speechSynthesis.getVoices();}

    checkAuth();
    console.log('[Vox Connect] Ready!');
});

window.addEventListener('resize',function(){if(window.innerWidth>768){const sb=document.getElementById('sidebar');if(sb)sb.classList.remove('open');}});