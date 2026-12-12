export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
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
    req.validatedBody = result.data;
    next();
  };
}
