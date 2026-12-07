require('dotenv').config();
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
(async () => {
  const username = process.env.ADMIN_USERNAME || 'sethji80';
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const dob = process.env.INITIAL_ADMIN_DOB;
  if (!password || !dob) {
    console.error('Set INITIAL_ADMIN_PASSWORD and INITIAL_ADMIN_DOB temporarily in your .env, then run npm run setup-admin. Remove those two temporary values after setup.');
    process.exit(1);
  }
  const [passwordHash, dobHash] = await Promise.all([bcrypt.hash(password, 12), bcrypt.hash(dob, 12)]);
  const envPath = path.resolve('.env');
  let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const put = (key, value) => {
    const line = `${key}=${value}`;
    const re = new RegExp(`^${key}=.*$`, 'm');
    env = re.test(env) ? env.replace(re, line) : `${env.trimEnd()}\n${line}\n`;
  };
  put('ADMIN_USERNAME', username); put('ADMIN_PASSWORD_HASH', passwordHash); put('ADMIN_DOB_HASH', dobHash);
  if (!process.env.JWT_SECRET) put('JWT_SECRET', require('crypto').randomBytes(48).toString('hex'));
  fs.writeFileSync(envPath, env, { mode: 0o600 });
  console.log('Admin password and DOB hashes saved to .env. Remove INITIAL_ADMIN_PASSWORD and INITIAL_ADMIN_DOB from .env if you added them. Never commit .env.');
})();
