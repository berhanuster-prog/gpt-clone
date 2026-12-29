export const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);

  // Visitors only see messages that were written for them, not internal details
  return res.status(status).json({
    success: false,
    message:
      err.isPublic || status < 500
        ? err.message
        : "Something went wrong. Please try again later.",
  });
};
