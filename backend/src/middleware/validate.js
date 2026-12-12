export function validate(schema) {
  return validateRequestPart(schema, 'body');
}

export function validateParams(schema) {
  return validateRequestPart(schema, 'params');
}

export function validateQuery(schema) {
  return validateRequestPart(schema, 'query');
}

function validateRequestPart(schema, requestPart) {
  return (req, res, next) => {
    const result = schema.safeParse(req[requestPart]);
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.') || 'form';
        fields[field] ??= issue.message;
      }
      return res.status(422).json({
        success: false,
        error: { message: 'Periksa kembali data yang Anda masukkan.', fields },
      });
    }
    if (requestPart === 'body') req.validatedBody = result.data;
    else if (requestPart === 'params') req.validatedParams = result.data;
    else req.validatedQuery = result.data;
    next();
  };
}
