// كل النصوص العربية بالكود (مفاتيح الترجمة)
const ts=require('typescript');const fs=require('fs'),path=require('path');
const AR=/[\u0621-\u064a]/;
module.exports=()=>{const keys=new Set();
(function w(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);if(fs.statSync(p).isDirectory()){w(p);continue}
if(!/\.(tsx?|mjs)$/.test(f)||/^(translate|search|geo|age)\./.test(f))continue;
const sf=ts.createSourceFile(p,fs.readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
(function v(n){let t;
if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))t=n.text;else if(ts.isJsxText(n))t=n.text.replace(/\s*\n\s*/g,' ');
else if(ts.isTemplateExpression(n))t=n.head.text+n.templateSpans.map((s,i)=>`{${i}}`+s.literal.text).join('');
if(t!==undefined){const core=t.replace(/^[\s\u200F]+|\s+$/g,'');if(AR.test(core))keys.add(core)}
ts.forEachChild(n,v)})(sf)}})('src');return [...keys]};
