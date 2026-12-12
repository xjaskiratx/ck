import 'dotenv/config';
import mongoose from 'mongoose';
import { User, Session } from '../models/Account.js';
import { connectDB } from '../config/db.js';
import { hashPassword, passwordProblem, normalizeUsername, USERNAME_PATTERN, loginOnlyPhone } from '../services/password.js';

// Creates an admin/staff account with username + password, or sets a new password for it.
// The password is read from stdin (first line), never from the command line:
//   node scripts/setPassword.js <username> admin|staff ["Full Name"]  < password-file
// Used by C:\BAILEY\Chaman Knit Admin Password.bat. Staff can also be managed on /staff/team.
const [rawUsername, role, ...nameParts] = process.argv.slice(2);
const username = normalizeUsername(rawUsername);
const name = nameParts.join(' ').trim();
if (!USERNAME_PATTERN.test(username) || !['admin', 'staff'].includes(role)) {
  throw new Error('Usage: node scripts/setPassword.js <username> admin|staff ["Full Name"]  (password on stdin)');
}
let input = '';
for await (const chunk of process.stdin) input += chunk;
const password = input.replace(/^\uFEFF/, '').split(/\r?\n/)[0];
const problem = passwordProblem(password);
if (problem) throw new Error(problem);

try {
  await connectDB();
  await User.init(); // builds the username index if missing (never drops existing indexes)
  const passwordHash = await hashPassword(password);
  const user = await User.findOne({ username });
  if (user) {
    user.set({ passwordHash, role, disabled: undefined, failedLogins: undefined, lockedUntil: undefined, ...(name ? { name } : {}) });
    await user.save();
    await Session.deleteMany({ user: user._id });
    console.log(`Password updated for ${username} (${role}). Old sign-ins were closed.`);
  } else {
    await User.create({ phone: loginOnlyPhone(username), name: name || username, username, passwordHash, role, verifiedAt: new Date() });
    console.log(`Account ${username} created as ${role}.`);
  }
} finally {
  await mongoose.disconnect();
}
