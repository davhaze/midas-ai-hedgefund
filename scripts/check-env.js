// Quick env check for required vars on install
const REQUIRED_DEV = ['ANTHROPIC_API_KEY'];
const RECOMMENDED = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'RISK_HMAC_SECRET',
];

console.log('\n🔍 Midas AI Hedge Fund — Environment Check');

if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
  const missingRequired = REQUIRED_DEV.filter(k => !process.env[k]);
  const missingRec = RECOMMENDED.filter(k => !process.env[k]);

  if (missingRequired.length > 0) {
    console.warn(`⚠  Missing required vars: ${missingRequired.join(', ')}`);
    console.warn('   Copy .env.local.example to .env.local and fill in your keys');
  }

  if (missingRec.length > 0) {
    console.warn(`ℹ  Recommended vars not set: ${missingRec.join(', ')}`);
    console.warn('   Some features will use placeholder/default values');
  }

  if (missingRequired.length === 0 && missingRec.length === 0) {
    console.log('✅ All env vars configured');
  }
}

const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;
const hasSupabase = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const hasHmac = !!process.env.RISK_HMAC_SECRET;

console.log(`   ${hasAnthropic ? '✅' : '❌'} Anthropic API    ${hasAnthropic ? `(${process.env.ANTHROPIC_API_KEY?.slice(0, 12)}...)` : ''}`);
console.log(`   ${hasSupabase ? '✅' : '❌'} Supabase         ${hasSupabase ? `(${process.env.NEXT_PUBLIC_SUPABASE_URL})` : '(placeholders)'}`);
console.log(`   ${hasHmac ? '✅' : '❌'} HMAC Security     ${hasHmac ? '(configured)' : '(disabled — set RISK_HMAC_SECRET)'}`);
console.log('');
