const sendSuccess = (res, payload = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    status: 'ok',
    ...payload,
  });
};

const sendError = (res, message, statusCode = 500, extra = undefined) => {
  return res.status(statusCode).json({
    status: 'error',
    message,
    ...(extra ? extra : {}),
  });
};

module.exports = {
  sendSuccess,
  sendError,
};