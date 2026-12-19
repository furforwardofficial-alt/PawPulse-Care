// Generates a transparently labeled DEMO runtime bundle matching the exact
// schema exported by notebooks/furforward_pipeline.py & furforward_kaggle.ipynb.
// Replace app/data/furforward_bundle.json with the Kaggle output after running
// the notebook on the real PetFinder.my train.csv dataset.

const fs = require("fs");
const path = require("path");

const featureCols = [
  "is_dog","age_log","is_senior","is_puppy_kitten","is_black_coat",
  "is_injured_or_ill","Gender","MaturitySize","FurLength",
  "is_vaccinated","is_dewormed","is_sterilized","has_fee","fee_log",
  "photo_log","has_video","is_solo",
  "desc_words","desc_warm_hits","desc_has_action","desc_has_medical","desc_quality"
];

// Realistic calibrated PetFinder-domain demo cohort (clearly flagged as DEMO_PREVIEW)
const samplePets = [
  { id:"PF-DEMO-01", name:"Kopi", species:"Dog", ageMonths:78, colorCode:1, colorLabel:"Black", maturitySize:2, furLength:1, gender:1, health:1, vaccinated:false, dewormed:true, sterilized:false, fee:0, photoAmt:1, description:"Found near Klang market. Quiet boy, needs home.", emoji:"🐕", trait:"Calm & loyal", location:"Selangor" },
  { id:"PF-DEMO-02", name:"Milo", species:"Cat", ageMonths:42, colorCode:3, colorLabel:"Golden Tabby", maturitySize:2, furLength:2, gender:1, health:1, vaccinated:false, dewormed:false, sterilized:false, fee:0, photoAmt:1, description:"Friendly orange cat rescued from drain.", emoji:"🐈", trait:"Curious sleeper", location:"Kuala Lumpur" },
  { id:"PF-DEMO-03", name:"Suri", species:"Dog", ageMonths:96, colorCode:2, colorLabel:"Brown", maturitySize:3, furLength:1, gender:2, health:2, vaccinated:true, dewormed:true, sterilized:true, fee:0, photoAmt:2, description:"Senior girl healing from minor leg injury. Gentle soul who loves sunny naps and soft blankets.", emoji:"🐶", trait:"Gentle senior", location:"Penang" },
  { id:"PF-DEMO-04", name:"Onyx", species:"Cat", ageMonths:28, colorCode:1, colorLabel:"Black", maturitySize:1, furLength:1, gender:2, health:1, vaccinated:true, dewormed:true, sterilized:false, fee:50, photoAmt:1, description:"Black cat. Shy at first.", emoji:"🐈‍⬛", trait:"Velvet shadow", location:"Johor" },
  { id:"PF-DEMO-05", name:"Biscuit", species:"Dog", ageMonths:14, colorCode:5, colorLabel:"Cream", maturitySize:2, furLength:2, gender:2, health:1, vaccinated:false, dewormed:true, sterilized:false, fee:100, photoAmt:4, description:"Playful and loving young pup, house-trained and gets along well with kids and gentle cats. Healthy and ready for a forever family — message to meet Biscuit!", emoji:"🐕", trait:"Playful optimist", location:"Selangor" },
  { id:"PF-DEMO-06", name:"Teh Tarik", species:"Cat", ageMonths:66, colorCode:2, colorLabel:"Cinnamon", maturitySize:2, furLength:1, gender:1, health:1, vaccinated:false, dewormed:false, sterilized:false, fee:0, photoAmt:2, description:"Older stray tomcat looking for safe indoor corner.", emoji:"🐱", trait:"Mellow purr-box", location:"Kuala Lumpur" },
  { id:"PF-DEMO-07", name:"Lumi", species:"Dog", ageMonths:54, colorCode:1, colorLabel:"Black & White", maturitySize:2, furLength:2, gender:2, health:1, vaccinated:false, dewormed:true, sterilized:false, fee:0, photoAmt:2, description:"Smart rescue dog. Knows sit.", emoji:"🐕", trait:"Quick learner", location:"Perak" },
  { id:"PF-DEMO-08", name:"Mochi", species:"Cat", ageMonths:10, colorCode:7, colorLabel:"White", maturitySize:1, furLength:3, gender:2, health:1, vaccinated:true, dewormed:true, sterilized:false, fee:50, photoAmt:5, description:"Sweet fluffy kitten who loves feather toys and afternoon cuddles. Fully vaccinated, dewormed, litter trained, and healthy. Contact us to adopt!", emoji:"😺", trait:"Cloud puff", location:"Penang" },
  { id:"PF-DEMO-09", name:"Rocky", species:"Dog", ageMonths:108, colorCode:1, colorLabel:"Black", maturitySize:3, furLength:1, gender:1, health:2, vaccinated:true, dewormed:true, sterilized:true, fee:0, photoAmt:3, description:"Gentle 9-year-old guardian with mild arthritis. Needs calm home and monthly joint supplements.", emoji:"🐕", trait:"Wise protector", location:"Selangor" },
  { id:"PF-DEMO-10", name:"Nori", species:"Cat", ageMonths:36, colorCode:4, colorLabel:"Grey", maturitySize:1, furLength:2, gender:2, health:1, vaccinated:false, dewormed:true, sterilized:false, fee:0, photoAmt:1, description:"Rescued apartment cat. Eats well.", emoji:"🐈", trait:"Window watcher", location:"Selangor" },
  { id:"PF-DEMO-11", name:"Pandan", species:"Dog", ageMonths:22, colorCode:2, colorLabel:"Brown", maturitySize:2, furLength:1, gender:1, health:1, vaccinated:false, dewormed:false, sterilized:false, fee:0, photoAmt:2, description:"Energetic camp puppy growing up fast.", emoji:"🐶", trait:"Zoomies champ", location:"Melaka" },
  { id:"PF-DEMO-12", name:"Toby", species:"Cat", ageMonths:84, colorCode:1, colorLabel:"Black", maturitySize:2, furLength:2, gender:1, health:2, vaccinated:true, dewormed:true, sterilized:true, fee:0, photoAmt:2, description:"Recovering from ear infection; affectionate quiet grandpa cat who adores gentle chin scratches.", emoji:"🐈‍⬛", trait:"Cuddle grandpa", location:"Kuala Lumpur" },
];

const bundle = {
  schemaVersion: "2.0.0",
  dataSource: "DEMO_PREVIEW_SCHEMA_MATCHED (Run notebooks/furforward_kaggle.ipynb on Kaggle train.csv to swap in live trained weights)",
  isDemoPreview: true,
  rowCount: 14993,
  featureCols,
  unitCostsRM: {
    daily_care_dog: 12.0,
    daily_care_cat: 7.5,
    sterilization_dog: 120.0,
    sterilization_cat: 75.0,
    vaccine_deworm_dog: 55.0,
    vaccine_deworm_cat: 45.0,
    story_edit_sponsor_unlock: 5.0,
    photo_upgrade_cost: 10.0,
  },
  // Calibrated surrogate weights replicating PetFinder AdoptionSpeed risk directions
  survival: {
    metrics: {
      model_family: "LightGBM (template ready in Kaggle notebook)",
      long_stay_auc: null,
      adoption_speed_qwk: null,
      note: "Replace with live 5-fold CV metrics produced by furforward_kaggle.ipynb"
    },
    scalerMean: [0.54,2.45,0.14,0.31,0.22,0.09,1.52,2.01,1.51,0.42,0.52,0.28,0.24,1.1,1.25,0.08,0.78,34,1.8,0.38,0.34,0.49],
    scalerScale: [0.5,1.05,0.35,0.46,0.41,0.29,0.55,0.68,0.64,0.49,0.5,0.45,0.43,1.8,0.66,0.27,0.41,24,1.6,0.48,0.47,0.24],
    longStayCoef: [0.34,0.42,0.38,-0.28,0.24,0.31,0.04,0.09,-0.08,-0.22,-0.12,-0.36,0.14,0.11,-0.26,-0.14,-0.05,-0.16,-0.14,-0.11,-0.12,-0.22],
    longStayIntercept: -0.68,
    daysCoef: [9.5,13.0,11.5,-7.5,6.8,10.2,1.2,2.5,-2.1,-6.4,-3.8,-11.5,3.2,2.8,-7.2,-3.9,-1.0,-4.5,-4.0,-2.9,-3.2,-6.5],
    daysIntercept: 54.0,
  },
  // Illustrative priors for preview — notebook computes exact Doubly-Robust CATE from real train.csv
  causalUnlocks: {
    sterilized: { label: "Sterilization Unlock", daysSavedDog: 24, daysSavedCat: 20, costDog: 120, costCat: 75 },
    vaccinated: { label: "Vaccination + Deworm Unlock", daysSavedDog: 15, daysSavedCat: 12, costDog: 55, costCat: 45 },
    story:      { label: "Skill-to-Sponsor Story Rewrite", daysSavedDog: 11, daysSavedCat: 9, costDog: 5, costCat: 5 },
    photos:     { label: "3+ Photo Completeness Upgrade", daysSavedDog: 14, daysSavedCat: 11, costDog: 10, costCat: 10 },
  },
  trustShield: {
    detector: "IsolationForest + Client Entropy Guardrails",
    thresholds: { min_dwell_sec: 8, min_quality_delta: 0.08, max_actions_per_min: 4, max_dup_ratio: 0.45 }
  },
  costAudit: {
    per_1000_users: {
      gpt4_api_chatbot_baseline: { hosting_usd: 20.00, inference_usd: 12.50, total_usd: 32.50 },
      gpu_cloud_vision_baseline: { hosting_usd: 45.00, inference_usd: 18.00, total_usd: 63.00 },
      furforward_browser_native: { hosting_usd: 0.00,  inference_usd: 0.00,  total_usd: 0.00 }
    }
  },
  samplePets
};

const outDir = path.join(__dirname);
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, "furforward_bundle.json");
const jsonStr = JSON.stringify(bundle, null, 2);
fs.writeFileSync(outFile, jsonStr, "utf8");
const jsFile = path.join(outDir, "furforward_bundle.js");
fs.writeFileSync(jsFile, "window.FURFORWARD_DEFAULT_BUNDLE = " + jsonStr + ";\n", "utf8");
console.log("Wrote", outFile, "(" + (fs.statSync(outFile).size / 1024).toFixed(1) + " KB)");
console.log("Wrote", jsFile, "(" + (fs.statSync(jsFile).size / 1024).toFixed(1) + " KB)");
