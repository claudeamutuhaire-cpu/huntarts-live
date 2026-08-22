const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'claudeamutuhaire@gmail.com').toLowerCase();

function hashPassword(pw){ return bcrypt.hashSync(pw, 10); }
function checkPassword(pw, hash){ return bcrypt.compareSync(pw, hash); }

function signSession(user){
  return jwt.sign({id:user.id, email:user.email, role:user.role, name:user.name}, SECRET, {expiresIn:'30d'});
}

function verifySession(token){
  try{ return jwt.verify(token, SECRET); }
  catch(e){ return null; }
}

module.exports = { hashPassword, checkPassword, signSession, verifySession, ADMIN_EMAIL };
