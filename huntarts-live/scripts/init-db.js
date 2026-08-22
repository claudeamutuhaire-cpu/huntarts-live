// Seeds subjects + a couple of starter feed posts and assignments.
// Run once after schema.sql: node scripts/init-db.js
require('dotenv').config();
const { pool } = require('../db');

const SUBJECTS = [
  {id:"phy",code:"P510",name:"Physics",type:"Principal",
    topics:["Mechanics","Waves & Optics","Electricity & Magnetism","Thermal Physics","Modern Physics"],
    tactics:[
      {t:"Show units in every answer",d:"UACE physics examiners deduct marks for missing or wrong SI units even when working is correct."},
      {t:"Draw and label diagrams first",d:"Circuit and ray diagrams earn independent marks — do them before writing equations."},
      {t:"Memorise derivations, not just formulas",d:"Paper 1 often asks you to derive an equation, not just apply it."},
      {t:"Practice paper 3 (practical) technique",d:"Precision in readings and error analysis is marked separately from your theory papers."}
    ]},
  {id:"che",code:"P511",name:"Chemistry",type:"Principal",
    topics:["Atomic Structure","Organic Chemistry","Chemical Bonding","Equilibria","Qualitative Analysis"],
    tactics:[
      {t:"Learn qualitative analysis tests cold",d:"Paper 3 practical marks hinge on correctly naming observations, not just getting a colour change."},
      {t:"Balance equations before anything else",d:"An unbalanced equation costs the mark even if the rest of your answer is right."},
      {t:"Use IUPAC naming consistently",d:"Organic chemistry answers lose marks for informal or inconsistent naming."}
    ]},
  {id:"bio",code:"P512",name:"Biology",type:"Principal",
    topics:["Cell Biology","Genetics","Ecology","Human Physiology","Plant Physiology"],
    tactics:[
      {t:"Structure essays with headed sub-points",d:"Paper 2 essay answers marked point-by-point reward clear structure over flowing prose."},
      {t:"Always relate structure to function",d:"UACE biology repeatedly rewards linking a structure's form to what it does."},
      {t:"Draw diagrams to scale, pencil labels first",d:"Practical paper diagrams are marked on accuracy and labelling technique."}
    ]},
  {id:"mth",code:"P425",name:"Mathematics",type:"Principal",
    topics:["Pure Mathematics","Statistics","Mechanics (Applied)","Numerical Methods"],
    tactics:[
      {t:"Show every algebraic step",d:"Method marks are awarded even when the final answer is wrong — never skip steps."},
      {t:"Master past-paper question patterns",d:"UACE Maths repeats structural question types yearly with different numbers."},
      {t:"Keep a formula sheet you rewrite from memory weekly",d:"Recall speed under exam time pressure is often the real bottleneck."}
    ]},
  {id:"eco",code:"P280",name:"Economics",type:"Principal",
    topics:["Micro-economics","Macro-economics","Public Finance","Development Economics","International Trade"],
    tactics:[
      {t:"Use Ugandan real-world examples",d:"Examiners consistently reward answers grounded in the local economy."},
      {t:"Draw and reference diagrams in every essay",d:"Supply/demand and macro diagrams are expected supporting evidence."},
      {t:"Structure essays: define, explain, evaluate",d:"The evaluation/conclusion section is where top-band marks are won."}
    ]},
  {id:"lit",code:"P250",name:"Literature in English",type:"Principal",
    topics:["Poetry","The Novel","Drama","African Literature","Unseen Comprehension"],
    tactics:[
      {t:"Quote precisely, don't paraphrase as quotation",d:"Examiners check quotes against the set text."},
      {t:"Always address the question's exact wording",d:"Generic prepared essays are capped low regardless of quality."},
      {t:"Build a theme-based revision grid per set text",d:"Cross-referencing themes is rewarded in comparative questions."}
    ]},
  {id:"geo",code:"P230",name:"Geography",type:"Principal",
    topics:["Physical Geography","Human Geography","Map Work","Regional Geography of Africa"],
    tactics:[
      {t:"Practice map reading weekly",d:"Map work technique is the most coachable, highest-return section."},
      {t:"Use case studies with real place names",d:"Vague examples are marked down against specific, named case studies."}
    ]},
  {id:"csm",code:"S850",name:"Sub-Math",type:"Subsidiary",
    topics:["Number & Algebra","Statistics Basics","Everyday Applications"],
    tactics:[{t:"Don't neglect the subsidiary — it affects your points total",d:"Subsidiary subjects count toward UACE point computation."}]},
  {id:"ict",code:"S875",name:"Sub-ICT",type:"Subsidiary",
    topics:["Computer Fundamentals","Networking Basics","Applications Software"],
    tactics:[{t:"Know terminology precisely",d:"Sub-ICT theory papers are largely definition and explanation based."}]}
];

async function run(){
  for(const s of SUBJECTS){
    await pool.query(
      `INSERT INTO subjects (id, code, name, type, topics, tactics)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (id) DO UPDATE SET code=$2, name=$3, type=$4, topics=$5, tactics=$6`,
      [s.id, s.code, s.name, s.type, JSON.stringify(s.topics), JSON.stringify(s.tactics)]
    );
  }
  console.log(`Seeded ${SUBJECTS.length} subjects.`);
  await pool.end();
}

run().catch(err=>{ console.error(err); process.exit(1); });
