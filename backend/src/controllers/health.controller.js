export function getHealth(req, res) {
  res.json({
    status: 'ok',
    message: 'DogTorCat API is running'
  })
}