// Universal COS Bucket Configuration for Nebula Project (JavaScript)
// Controls ALL COS operations (upload/download) between China and EU regions

// ==================================================================
// UNIVERSAL BUCKET SWITCH - CHANGE THIS ONE LINE TO SWITCH EVERYTHING
// ==================================================================
// true  = Use EU/Frankfurt buckets (nebulaeu-1352755232, eu-frankfurt)
// false = Use China buckets (nebula-1352755232, ap-guangzhou)
const USE_EUROPE_BUCKET = true;  // ← CHANGE THIS LINE TO SWITCH ALL COS OPERATIONS

// ==================================================================
// AUTOMATIC BUCKET CONFIGURATION (DO NOT MODIFY)
// ==================================================================

let COS_BUCKET, COS_REGION, COS_BUCKET_URL, REGION_NAME;

if (USE_EUROPE_BUCKET) {
    // EU/Frankfurt Configuration
    COS_BUCKET = "nebulaeu-1352755232";
    COS_REGION = "eu-frankfurt";
    COS_BUCKET_URL = "nebulaeu-1352755232.cos.eu-frankfurt.myqcloud.com";
    REGION_NAME = "EU/Frankfurt";
} else {
    // China/Guangzhou Configuration  
    COS_BUCKET = "nebula-1352755232";
    COS_REGION = "ap-guangzhou";
    COS_BUCKET_URL = "nebula-1352755232.cos.ap-guangzhou.myqcloud.com";
    REGION_NAME = "China/Guangzhou";
}

// ==================================================================
// CONFIGURATION SUMMARY
// ==================================================================
console.log(`🌍 COS Configuration: ${REGION_NAME}`);
console.log(`📦 Bucket: ${COS_BUCKET}`);
console.log(`🗺️  Region: ${COS_REGION}`);

module.exports = {
    USE_EUROPE_BUCKET,
    COS_BUCKET,
    COS_REGION,
    COS_BUCKET_URL,
    REGION_NAME
};

