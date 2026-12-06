// The hosted site has no Sensor Bio key and no raw export, so the live pull answers honestly instead.
module.exports = (req, res) => {
  res.status(503).json({ detail: 'the live pull runs on the demo laptop, which holds the Sensor Bio key' })
}
