const {onCall, HttpsError} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const crypto = require("crypto");
initializeApp();
const db = getFirestore();
const hash = s => crypto.createHash("sha256").update(s).digest("hex");
const clean = s => typeof s === "string" ? s.trim() : "";

exports.createForm = onCall(async request => {
  const {person, questions} = request.data || {};
  if (!clean(person) || clean(person).length > 80) throw new HttpsError("invalid-argument","Enter a valid name.");
  if (!Array.isArray(questions) || questions.length !== 10) throw new HttpsError("invalid-argument","Exactly 10 questions are required.");
  for (const q of questions) {
    if (!clean(q.text) || !Array.isArray(q.options) || q.options.length !== 4 ||
        q.options.some(o => !clean(o.text))) throw new HttpsError("invalid-argument","Each question needs text and exactly 4 options.");
  }
  // Image metadata update after uploads; secret token is verified before writing.
  if (request.data.updateImages) {
    const {formId, adminToken} = request.data;
    if (!formId || !adminToken) throw new HttpsError("invalid-argument","Missing private credentials.");
    const ref = db.collection("forms").doc(formId);
    const snap = await ref.get();
    if (!snap.exists || snap.data().adminHash !== hash(adminToken)) throw new HttpsError("permission-denied","Invalid private link.");
    await ref.update({questions: questions.map(q=>({text:clean(q.text),options:q.options.map(o=>({text:clean(o.text),imageUrl:o.imageUrl||null}))}))});
    return {ok:true};
  }
  const formId = crypto.randomBytes(12).toString("hex");
  const adminToken = crypto.randomBytes(32).toString("hex");
  await db.collection("forms").doc(formId).set({
    person: clean(person),
    questions: questions.map(q=>({text:clean(q.text),options:q.options.map(o=>({text:clean(o.text),imageUrl:null}))})),
    adminHash: hash(adminToken),
    createdAt: FieldValue.serverTimestamp()
  });
  return {formId, adminToken};
});

exports.submitResponse = onCall(async request => {
  const {formId, name, answers} = request.data || {};
  if (!/^[a-f0-9]{24}$/.test(formId||"") || !clean(name) || clean(name).length>80 ||
      !Array.isArray(answers) || answers.length!==10 || answers.some(a=>!Number.isInteger(a)||a<0||a>3))
    throw new HttpsError("invalid-argument","Please provide your name and all 10 answers.");
  const formRef=db.collection("forms").doc(formId);
  const snap=await formRef.get();
  if(!snap.exists) throw new HttpsError("not-found","Questionnaire not found.");
  await formRef.collection("responses").add({name:clean(name),answers,createdAt:FieldValue.serverTimestamp()});
  return {ok:true};
});

exports.getResults = onCall(async request => {
  const {formId, adminToken, publicOnly} = request.data || {};
  if (!/^[a-f0-9]{24}$/.test(formId||"")) throw new HttpsError("invalid-argument","Invalid questionnaire.");
  const ref=db.collection("forms").doc(formId), snap=await ref.get();
  if(!snap.exists) throw new HttpsError("not-found","Questionnaire not found.");
  const form=snap.data();
  if(!publicOnly && (!adminToken || form.adminHash!==hash(adminToken)))
    throw new HttpsError("permission-denied","Private admin link is invalid.");
  const questions=form.questions.map(q=>({text:q.text,options:q.options.map(o=>({text:o.text,imageUrl:o.imageUrl||null}))}));
  if(publicOnly) return {person:form.person,questions};
  const responses=await ref.collection("responses").orderBy("createdAt","desc").get();
  return {person:form.person,questions,responses:responses.docs.map(d=>({
    name:d.data().name,answers:d.data().answers,
    createdAt:d.data().createdAt?.toDate().toISOString()||new Date().toISOString()
  }))};
});