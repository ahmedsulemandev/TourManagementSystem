export const apiNotFound = (req, res) => res.status(404).json({
  success: false,
  message: 'API endpoint not found.'
});

export const errorHandler = (error, req, res, next) => {
  console.error('Unhandled API error:', error.code || error.name || 'UnknownError');

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON request body.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body is too large.' });
  }

  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? 'An unexpected server error occurred.' : 'Invalid request.'
  });
};
