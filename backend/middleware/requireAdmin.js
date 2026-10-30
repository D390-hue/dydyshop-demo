module.exports = function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé à l’administrateur.' });
  }
  next();
};
