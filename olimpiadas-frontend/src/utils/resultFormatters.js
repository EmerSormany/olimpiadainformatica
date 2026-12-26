export const maskSensitiveCPF = (cpf) => {
  const digits = String(cpf ?? '').replace(/\D/g, '');
  if (!digits) return '';

  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.***.***-${digits.slice(-2)}`;
  }

  if (digits.length >= 5) {
    return `${digits.slice(0, 3)}${'*'.repeat(digits.length - 5)}${digits.slice(-2)}`;
  }

  return '*'.repeat(digits.length);
};

export const maskSensitivePhone = (phone) => {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return '';

  if (digits.length < 4) {
    return '*'.repeat(digits.length);
  }

  const lastFour = digits.slice(-4);
  const middleMask = digits.length === 10 ? '****' : '*****';

  return `(**) ${middleMask}-${lastFour}`;
};

export const maskSensitiveEmail = (email) => {
  const trimmed = String(email ?? '').trim();
  if (!trimmed) return '';

  const atIndex = trimmed.indexOf('@');
  if (atIndex === -1) {
    return trimmed.length > 2 ? `${trimmed.slice(0, 2)}${'*'.repeat(trimmed.length - 2)}` : '*'.repeat(trimmed.length);
  }

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  let maskedLocal;
  if (local.length > 3) {
    maskedLocal = `${local.slice(0, 2)}${'*'.repeat(local.length - 3)}${local.slice(-1)}`;
  } else if (local.length === 3) {
    maskedLocal = `${local[0]}*${local[2]}`;
  } else if (local.length === 2) {
    maskedLocal = `${local[0]}*`;
  } else {
    maskedLocal = '*';
  }

  const lastDotIndex = domain.lastIndexOf('.');
  let maskedDomain;
  if (lastDotIndex > 0) {
    const beforeLastDot = domain.slice(0, lastDotIndex);
    const afterLastDot = domain.slice(lastDotIndex);
    const maskedBeforeDot =
      beforeLastDot.length > 1
        ? `${beforeLastDot[0]}${'*'.repeat(beforeLastDot.length - 1)}`
        : '*';
    maskedDomain = `${maskedBeforeDot}${afterLastDot}`;
  } else {
    maskedDomain = domain.length > 1 ? `${domain[0]}${'*'.repeat(domain.length - 1)}` : '*';
  }

  return `${maskedLocal}@${maskedDomain}`;
};

const SCHOOL_YEAR_LABELS = {
  '9_fundamental': '9º ano do fundamental',
  '3_medio': '3º ano do médio',
};

export const formatSchoolYear = (schoolYear) => {
  if (!schoolYear) return 'Não informada';
  return SCHOOL_YEAR_LABELS[schoolYear] || schoolYear;
};

export const formatGrade = (grade) => {
  if (grade !== null && grade !== undefined && String(grade).trim() !== '') {
    return String(grade);
  }
  return 'Sem nota';
};
