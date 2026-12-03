const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured with at least 32 characters before starting HuntArts.');
}
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
if (!ADMIN_EMAIL) {
  throw new Error('ADMIN_EMAIL must be configured before starting HuntArts.');
}

function hashPassword(pw){ return bcrypt.hashSync(pw, 12); }
function checkPassword(pw, hash){ return bcrypt.compareSync(pw, hash); }

function signSession(user){
  return jwt.sign(
    {id:user.id, email:user.email, role:user.role, name:user.name},
    SECRET,
    {expiresIn:'12h', issuer:'huntarts-live', audience:'huntarts-users'}
  );
}

function verifySession(token){
  try{
    return jwt.verify(token, SECRET, {
      issuer:'huntarts-live',
      audience:'huntarts-users'
    });
  } catch(e){
    return null;
  }
}

module.exports = { hashPassword, checkPassword, signSession, verifySession, ADMIN_EMAIL };
