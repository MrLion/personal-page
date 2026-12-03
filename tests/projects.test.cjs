const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class Element{constructor(tag){this.tag=tag;this.children=[];this.attributes={}}append(...children){this.children.push(...children)}replaceChildren(...children){this.children=children}setAttribute(k,v){this.attributes[k]=v}}
const list=new Element('div'),section=new Element('section');
const context={window:{},URL,document:{createElement:tag=>new Element(tag)},$:id=>id==='projectList'?list:section};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../site.config.js'),'utf8'),context);
const projects=[...context.window.PERSONAL_SITE.projects,{name:'Second project',url:'https://example.com/tool'},{name:'Invalid',url:'javascript:alert(1)'}];
context.config={projects};const source=fs.readFileSync(path.join(__dirname,'../site.js'),'utf8');vm.runInContext(source.slice(source.indexOf('function renderProjects(){')),context);
assert.equal(list.children.length,3);assert.equal(list.children[0].href,'https://fred.mishchenko.us/');assert.equal(list.children[1].href,'https://pm-harness-promo.vercel.app/');assert.equal(list.children[1].children[0].textContent,'02');assert.equal(list.children[2].href,'https://example.com/tool');assert.equal(list.children[2].children[0].textContent,'03');assert.equal(list.children[0].target,'_blank');assert.equal(list.children[0].rel,'noopener noreferrer');assert.equal(section.hidden,false);
context.config.projects=[];context.renderProjects();assert.equal(section.hidden,true);assert.equal(list.children.length,0);
console.log('PASS configurable multiple-project links, optional details, safe URLs, external-link behavior, and empty state.');
