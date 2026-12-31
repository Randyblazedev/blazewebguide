// Practice workspace for web lessons and written exercises.
var Practice=(function(){
  var files=['html','css','js'];
  var names={html:'index.html',css:'styles.css',js:'script.js'};
  var current=null;
  function escape(s){return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function mode(lesson){
    var t=lesson.title||'';
    if(/html|text formatting|creating links|images on the web|tables & data/i.test(t))return 'web';
    if(/\bcss\b|flexbox|grid layout|typography|colors & backgrounds|box model/i.test(t))return 'web';
    if(/javascript|arrow functions|dom manipulation|events & event listeners/i.test(t))return 'web';
    return 'written';
  }
  function initial(lesson){
    return {html:'<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <title>My exercise</title>\n</head>\n<body>\n  <main id="app">\n    <h1>My exercise</h1>\n  </main>\n</body>\n</html>',css:'',js:'',answer:'',evidence:'',reviewed:false};
  }
  function markup(lesson){
    if(mode(lesson)==='written')return '<div class="practice-work"><label for="practice-answer">Your response</label><textarea id="practice-answer" class="practice-answer" placeholder="Describe your solution and how you would check it."></textarea></div>'+reviewMarkup(true);
    return '<div class="practice-work"><div class="practice-tabs" role="group" aria-label="Exercise files">'+files.map(function(f){return '<button type="button" data-practice-tab="'+f+'" aria-pressed="false">'+names[f]+'</button>';}).join('')+'</div>'+
      '<label class="sr-only" for="chal-editor">Current file</label><textarea class="editor" id="chal-editor" spellcheck="false" aria-label="Code editor"></textarea>'+
      '<div class="practice-tools"><button class="btn btn-primary" data-action="chal-run">Run preview</button><button class="btn btn-ghost" data-action="chal-reset">Reset files</button></div></div>'+
      '<div class="preview-wrap"><div class="bar">Exercise preview</div><iframe id="chal-preview" title="Exercise preview" sandbox="allow-scripts"></iframe></div>'+
      (rules[lesson.id]?'':reviewMarkup());
  }
  function reviewMarkup(written){
    return '<div class="practice-review"><p>For this exercise, review your work against the task above.</p>'+
      (written?'':'<label for="practice-evidence">What did you do and how did you check it?</label><textarea id="practice-evidence" class="practice-answer" rows="3"></textarea>')+
      '<label class="practice-check"><input type="checkbox" id="practice-reviewed"> I reviewed my work against the task.</label></div>';
  }
  function save(){
    if(!current)return;
    try{localStorage.setItem(current.key,JSON.stringify(current.draft));}catch(e){}
  }
  function selectFile(file){
    if(!current||!current.draft||!names[file])return;
    var editor=document.getElementById('chal-editor');
    if(!editor)return;
    current.file=file;editor.value=current.draft[file];
    document.querySelectorAll('[data-practice-tab]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.practiceTab===file));});
  }
  function mount(lesson){
    current=null;
    if(!lesson||!document.getElementById('lesson-practice'))return;
    var draft=initial(lesson),key='bwg_practice_'+lesson.id;
    try{var saved=JSON.parse(localStorage.getItem(key)||'null');if(saved)Object.keys(draft).forEach(function(k){if(typeof saved[k]===typeof draft[k])draft[k]=saved[k];});}catch(e){}
    current={lesson:lesson,key:key,draft:draft,file:'html'};
    var editor=document.getElementById('chal-editor');
    if(editor){
      document.querySelectorAll('[data-practice-tab]').forEach(function(b){b.onclick=function(){selectFile(b.dataset.practiceTab);};});
      editor.oninput=function(){current.draft[current.file]=editor.value;save();};
      selectFile('html');preview();
    }
    [['practice-answer','answer'],['practice-evidence','evidence'],['practice-reviewed','reviewed']].forEach(function(pair){
      var el=document.getElementById(pair[0]);if(!el)return;
      var checkbox=pair[1]==='reviewed';
      if(checkbox)el.checked=draft[pair[1]];else el.value=draft[pair[1]];
      el[checkbox?'onchange':'oninput']=function(){draft[pair[1]]=checkbox?el.checked:el.value;save();};
    });
  }
  function preview(){
    var frame=document.getElementById('chal-preview');
    if(!current||!frame)return;
    var d=current.draft,doc=new DOMParser().parseFromString(d.html,'text/html');
    var link=Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).find(function(el){return el.getAttribute('href')==='styles.css';});
    var style=doc.createElement('style');style.textContent=d.css;
    if(link)link.replaceWith(style);else doc.head.appendChild(style);
    if(d.js.trim()){
      var output=doc.createElement('pre');output.id='practice-console';output.style.cssText='padding:12px;background:#171b24;color:#e2e8f0;white-space:pre-wrap';output.textContent='Console output\n';doc.body.appendChild(output);
      var setup=doc.createElement('script');
      setup.textContent='('+function(){
        var out=document.getElementById('practice-console'),original=console.log;
        console.log=function(){
          var values=Array.from(arguments).map(function(v){try{return typeof v==='object'?JSON.stringify(v):String(v);}catch(e){return String(v);}});
          out.textContent+=values.join(' ')+'\n';original.apply(console,arguments);
        };
        window.addEventListener('error',function(e){out.textContent+='Error: '+e.message+'\n';});
      }.toString()+')();';
      doc.body.appendChild(setup);
    }
    var script=doc.createElement('script');script.textContent=d.js;doc.body.appendChild(script);
    frame.srcdoc='<!doctype html>\n'+doc.documentElement.outerHTML;
  }
  function reset(){
    if(!current)return;
    var lesson=current.lesson;current.draft=initial(lesson);save();mount(lesson);
  }
  var rules={
    'beginner-1-1':function(h){return [['Page title',!!h.querySelector('title')&&!!h.title.trim()],['Main heading',!!h.querySelector('h1')],['Paragraph',!!h.querySelector('p')]];},
    'beginner-1-2':function(h){var tags=['b','strong','i','em','mark','small','del','ins','sub','sup','code'];return [['Five formatting tags',tags.filter(function(t){return h.querySelector(t);}).length>=5],['Paragraph',!!h.querySelector('p')],['Subscript and superscript',!!h.querySelector('sub')&&!!h.querySelector('sup')],['Highlight and code',!!h.querySelector('mark')&&!!h.querySelector('code')]];},
    'beginner-1-3':function(h){var links=Array.from(h.querySelectorAll('nav a[href]')),urls=links.map(function(a){return a.getAttribute('href');});return [['Four navigation links',links.length>=4],['External link',urls.some(function(u){return /^https?:\/\//i.test(u);})],['Email link',urls.some(function(u){return /^mailto:/i.test(u);})],['Anchor link',urls.some(function(u){return /^#.+/.test(u);})]];},
    'beginner-1-4':function(h){var imgs=Array.from(h.querySelectorAll('img'));return [['Three images',imgs.length>=3],['Alt text and dimensions',imgs.length>=3&&imgs.every(function(i){return i.hasAttribute('alt')&&i.hasAttribute('width')&&i.hasAttribute('height');})],['Lazy loading and srcset',imgs.some(function(i){return i.getAttribute('loading')==='lazy';})&&imgs.some(function(i){return i.hasAttribute('srcset');})],['Figure caption',!!h.querySelector('figure figcaption')]];},
    'beginner-1-5':function(h){return [['Nested unordered list',!!h.querySelector('ul ul')],['Roman numeral list',!!h.querySelector('ol[type="I"],ol[type="i"]')],['Five glossary terms',h.querySelectorAll('dl dt').length>=5&&h.querySelectorAll('dl dd').length>=5]];},
    'beginner-1-6':function(h){return [['Table sections',!!h.querySelector('table thead')&&!!h.querySelector('table tbody')&&!!h.querySelector('table tfoot')],['Caption and scoped headers',!!h.querySelector('table caption')&&!!h.querySelector('th[scope]')],['Spanning cells',!!h.querySelector('[colspan]')&&!!h.querySelector('[rowspan]')]];},
    'beginner-1-7':function(h,d){return [['Inline styles',!!h.querySelector('[style]')],['Internal styles',!!h.querySelector('style')],['External stylesheet',!!h.querySelector('link[rel="stylesheet"][href="styles.css"]')&&/\{/.test(d.css)]];},
    'beginner-1-8':function(h,d){var css=d.css+' '+Array.from(h.querySelectorAll('style')).map(function(x){return x.textContent;}).join(' ');return [['Gradient',/gradient\(/i.test(css)],['RGBA color',/rgba\(/i.test(css)],['Background image and cover',/background(?:-image)?\s*:[^;]*url\(/i.test(css)&&/\bcover\b/i.test(css)]];},
    'beginner-1-9':function(h,d){var css=d.css+' '+Array.from(h.querySelectorAll('style')).map(function(x){return x.textContent;}).join(' ');return [['Font family',/font-family\s*:/i.test(css)],['Letter spacing',/letter-spacing\s*:/i.test(css)],['Uppercase and line height',/text-transform\s*:\s*uppercase/i.test(css)&&/line-height\s*:/i.test(css)]];},
    'beginner-1-10':function(h,d){var css=d.css+' '+Array.from(h.querySelectorAll('style')).map(function(x){return x.textContent;}).join(' ');return [['Content box',/box-sizing\s*:\s*content-box/i.test(css)],['Border box',/box-sizing\s*:\s*border-box/i.test(css)],['Width, padding and border',/\bwidth\s*:/i.test(css)&&/\bpadding\s*:/i.test(css)&&/\bborder\s*:/i.test(css)]];},
    'beginner-1-11':function(h,d){return [['Flex layout',/display\s*:\s*(?:inline-)?flex/i.test(d.css)],['Space between',/justify-content\s*:\s*space-between/i.test(d.css)],['Vertical alignment',/align-items\s*:\s*center/i.test(d.css)]];},
    'beginner-1-12':function(h,d){return [['Grid layout',/display\s*:\s*(?:inline-)?grid/i.test(d.css)],['Grid columns',/grid-template-columns\s*:/i.test(d.css)],['Named areas',/grid-template-areas\s*:/i.test(d.css)]];},
    'beginner-1-13':function(h,d){return [['Const and let',/\bconst\s+\w+/.test(d.js)&&/\blet\s+\w+/.test(d.js)],['Array and object',/\[[^\]]*\]/.test(d.js)&&/\{[^}]*:/.test(d.js)],['Type inspection',/\btypeof\b/.test(d.js)]];},
    'beginner-1-14':function(h,d){return [['Arrow functions',/(?:\([^)]*\)|\b\w+)\s*=>/g.test(d.js)],['Filter and rest parameter',/\.filter\s*\(/.test(d.js)&&/\.\.\.\w+/.test(d.js)]];}
  };
  function check(){
    if(!current)return {ok:false,message:'Open an exercise first.'};
    var d=current.draft,rule=rules[current.lesson.id];
    if(!rule){
      var response=mode(current.lesson)==='written'?d.answer:d.evidence;
      return {ok:!!d.reviewed&&response.trim().length>=20,message:'Write a short explanation and confirm your self-review.'};
    }
    var html=new DOMParser().parseFromString(d.html,'text/html');
    var results=rule(html,d);
    return {ok:results.every(function(r){return r[1];}),message:results.map(function(r){return (r[1]?'✓ ':'○ ')+r[0];}).join('\n'),checks:results};
  }
  function answer(){
    if(!current)return '';
    var d=current.draft;
    return mode(current.lesson)==='written'?d.answer:'HTML:\n'+d.html+'\nCSS:\n'+d.css+'\nJavaScript:\n'+d.js+'\n'+d.evidence;
  }
  return {markup:markup,mount:mount,preview:preview,reset:reset,check:check,answer:answer};
})();
