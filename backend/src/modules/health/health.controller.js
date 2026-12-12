export function getHealth(req, res) {
  res.json({
    success: true,
    data: {
      status: 'ok',
      service: 'kuliahmate-api',
      timestamp: new Date().toISOString(),
    },
  });
}
