export interface AuthorInput {
  id?: string;
  fullName: string;
  department: string;
  institution?: string;
  academicDegree?: string;
  designation?: string;
  email?: string;
  affiliation?: string;
  country?: string;
  isCorresponding?: boolean;
  sortOrder?: number;
}

export interface AuthorFieldErrors {
  fullName?: string;
  department?: string;
  email?: string;
}

export interface AuthorValidationResult {
  valid: boolean;
  hasAuthors: boolean;
  fieldErrors: Record<number, AuthorFieldErrors>;
  globalErrors: string[];
  warnings: string[];
}

export interface FormattedAffiliationLine {
  number: number;
  showNumber: boolean;
  department: string;
  institution: string;
  affiliation: string;
  country: string;
  formatted: string;
}

export interface FormattedAuthorBylineItem {
  index: number;
  fullName: string;
  affiliationNumber: number;
  showAffiliationNumber: boolean;
  isCorresponding: boolean;
  academicDegree: string;
  designation: string;
  email: string;
}

export type AuthorLineKey =
  | 'fullName'
  | 'department'
  | 'institution'
  | 'academicDegree'
  | 'designation'
  | 'affiliation'
  | 'country'
  | 'email';

export interface FormattedAuthorBlockLine {
  key: AuthorLineKey;
  label: string;
  value: string;
  displayText: string;
}

export interface FormattedAuthorBlock {
  index: number;
  orderNumber: number;
  fullName: string;
  isCorresponding: boolean;
  department: string;
  institution: string;
  academicDegree: string;
  designation: string;
  affiliation: string;
  country: string;
  email: string;
  lines: FormattedAuthorBlockLine[];
}

export interface FormattedManuscriptAuthors {
  hasAuthors: boolean;
  multipleAuthors: boolean;
  useSuperscripts: boolean;
  bylineItems: FormattedAuthorBylineItem[];
  affiliationLines: FormattedAffiliationLine[];
  authorBlocks: FormattedAuthorBlock[];
  correspondingAuthors: {
    fullName: string;
    academicDegree: string;
    designation: string;
    department: string;
    institution: string;
    country: string;
    email: string;
  }[];
  emailEntries: { fullName: string; email: string }[];
  designationEntries: { fullName: string; designation: string }[];
  plainAuthorsText: string;
  plainAffiliationsText: string;
  missingAuthorWarning: string | null;
}

const GENERIC_AUTHOR_STRINGS = new Set([
  'researchmate investigator',
  'computational research laboratory',
  'local research laboratory',
  'local computational research lab',
  'principal investigator',
  'research institution',
  'research laboratory',
]);

export function isGenericPlaceholderAuthorValue(value?: string | null): boolean {
  if (!value) return false;
  return GENERIC_AUTHOR_STRINGS.has(value.trim().toLowerCase());
}

export function createEmptyAuthor(): AuthorInput {
  return {
    fullName: '',
    department: '',
    institution: '',
    academicDegree: '',
    designation: '',
    email: '',
    affiliation: '',
    country: '',
    isCorresponding: false,
  };
}

export function normalizeAuthorInput(raw: Partial<AuthorInput>, sortOrder = 0): AuthorInput {
  return {
    id: raw.id,
    fullName: String(raw.fullName ?? '').trim(),
    department: String(raw.department ?? '').trim(),
    institution: String(raw.institution ?? '').trim(),
    academicDegree: String(raw.academicDegree ?? '').trim(),
    designation: String(raw.designation ?? '').trim(),
    email: String(raw.email ?? '').trim(),
    affiliation: String(raw.affiliation ?? '').trim(),
    country: String(raw.country ?? '').trim(),
    isCorresponding: Boolean(raw.isCorresponding),
    sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : sortOrder,
  };
}

export function normalizeAuthorList(rawList: unknown): AuthorInput[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item, idx) => normalizeAuthorInput((item || {}) as Partial<AuthorInput>, idx));
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function validateAuthors(
  authors: AuthorInput[],
  options: { requireAtLeastOne?: boolean } = {}
): AuthorValidationResult {
  const { requireAtLeastOne = false } = options;
  const fieldErrors: Record<number, AuthorFieldErrors> = {};
  const globalErrors: string[] = [];
  const warnings: string[] = [];

  if (!authors || authors.length === 0) {
    if (requireAtLeastOne) {
      globalErrors.push('At least one researcher / author (Full Name and Department) is required.');
    } else {
      warnings.push(
        'No researcher or author information is configured for this project. Add author details before final submission.'
      );
    }
    return {
      valid: globalErrors.length === 0,
      hasAuthors: false,
      fieldErrors,
      globalErrors,
      warnings,
    };
  }

  authors.forEach((rawAuthor, idx) => {
    const a = normalizeAuthorInput(rawAuthor, idx);
    const errs: AuthorFieldErrors = {};

    if (!a.fullName) {
      errs.fullName = 'Researcher full name cannot be empty.';
    } else if (isGenericPlaceholderAuthorValue(a.fullName)) {
      errs.fullName = 'Enter a real researcher name rather than a generic placeholder.';
    }

    if (!a.department) {
      errs.department = 'Department / research department cannot be empty.';
    } else if (isGenericPlaceholderAuthorValue(a.department)) {
      errs.department = 'Enter a real department name rather than a generic placeholder.';
    }

    if (a.email && !isValidEmail(a.email)) {
      errs.email = 'Please enter a valid email address (e.g. john@example.edu).';
    }

    if (Object.keys(errs).length > 0) {
      fieldErrors[idx] = errs;
    }
  });

  if (authors.length > 1 && !authors.some((a) => Boolean(a.isCorresponding))) {
    globalErrors.push('A corresponding author must be selected when multiple authors are configured.');
  }

  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  return {
    valid: !hasFieldErrors && globalErrors.length === 0,
    hasAuthors: true,
    fieldErrors,
    globalErrors,
    warnings,
  };
}

function buildAffiliationKey(author: AuthorInput): string {
  return [
    author.department.trim().toLowerCase(),
    (author.institution || '').trim().toLowerCase(),
    (author.affiliation || '').trim().toLowerCase(),
    (author.country || '').trim().toLowerCase(),
  ].join('|');
}

function formatSingleAffiliationParts(author: AuthorInput): string {
  const rawParts = [
    author.department.trim(),
    (author.affiliation || '').trim(),
    (author.institution || '').trim(),
    (author.country || '').trim(),
  ].filter(Boolean);

  const deduped: string[] = [];
  for (const part of rawParts) {
    if (!deduped.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      deduped.push(part);
    }
  }
  return deduped.join(', ');
}

export function formatAuthorAffiliations(
  rawAuthors: AuthorInput[] | null | undefined,
  options: { showEmail?: boolean } = {}
): FormattedManuscriptAuthors {
  const { showEmail = true } = options;
  const authors = (rawAuthors || [])
    .map((a, idx) => normalizeAuthorInput(a, idx))
    .filter((a) => a.fullName.length > 0 || a.department.length > 0);

  if (authors.length === 0) {
    return {
      hasAuthors: false,
      multipleAuthors: false,
      useSuperscripts: false,
      bylineItems: [],
      affiliationLines: [],
      authorBlocks: [],
      correspondingAuthors: [],
      emailEntries: [],
      designationEntries: [],
      plainAuthorsText: '',
      plainAffiliationsText: '',
      missingAuthorWarning:
        'Missing Researcher & Author Information: No author or department metadata is configured for this project.',
    };
  }

  const keyToAffNumber = new Map<string, number>();
  const rawAffiliationLines: Omit<FormattedAffiliationLine, 'showNumber'>[] = [];

  for (const a of authors) {
    const key = buildAffiliationKey(a);
    if (!keyToAffNumber.has(key)) {
      const number = rawAffiliationLines.length + 1;
      keyToAffNumber.set(key, number);
      rawAffiliationLines.push({
        number,
        department: a.department,
        institution: a.institution || '',
        affiliation: a.affiliation || '',
        country: a.country || '',
        formatted: formatSingleAffiliationParts(a),
      });
    }
  }

  // Only show numbered superscripts when authors belong to different departments/institutions
  const useSuperscripts = rawAffiliationLines.length > 1;

  const affiliationLines: FormattedAffiliationLine[] = rawAffiliationLines.map((line) => ({
    ...line,
    showNumber: useSuperscripts,
  }));

  const bylineItems: FormattedAuthorBylineItem[] = authors.map((a, idx) => {
    const affNum = keyToAffNumber.get(buildAffiliationKey(a)) || 1;
    return {
      index: idx,
      fullName: a.fullName || `Author ${idx + 1}`,
      affiliationNumber: affNum,
      showAffiliationNumber: useSuperscripts,
      isCorresponding: Boolean(a.isCorresponding),
      academicDegree: a.academicDegree || '',
      designation: a.designation || '',
      email: showEmail ? a.email || '' : '',
    };
  });

  const authorBlocks: FormattedAuthorBlock[] = authors.map((a, idx) => {
    const visibleEmail = showEmail && a.email ? a.email : '';
    const isCorr = Boolean(a.isCorresponding);
    const nameValue = a.fullName || `Author ${idx + 1}`;
    const nameDisplay = isCorr ? `${nameValue} * (Corresponding Author)` : nameValue;

    const lines: FormattedAuthorBlockLine[] = [
      {
        key: 'fullName',
        label: 'Researcher Full Name',
        value: nameValue,
        displayText: nameDisplay,
      },
    ];

    const pushIfPresent = (
      key: FormattedAuthorBlockLine['key'],
      label: string,
      value?: string
    ) => {
      const trimmed = (value || '').trim();
      if (!trimmed) return;
      lines.push({ key, label, value: trimmed, displayText: trimmed });
    };

    pushIfPresent('department', 'Department', a.department);
    pushIfPresent('institution', 'Institution', a.institution);
    pushIfPresent('academicDegree', 'Academic Degree', a.academicDegree);
    pushIfPresent('designation', 'Designation', a.designation);
    pushIfPresent('affiliation', 'Researcher Affiliation', a.affiliation);
    pushIfPresent('country', 'Country', a.country);
    pushIfPresent('email', 'Email', visibleEmail);

    return {
      index: idx,
      orderNumber: idx + 1,
      fullName: nameValue,
      isCorresponding: isCorr,
      department: a.department || '',
      institution: a.institution || '',
      academicDegree: a.academicDegree || '',
      designation: a.designation || '',
      affiliation: a.affiliation || '',
      country: a.country || '',
      email: visibleEmail,
      lines,
    };
  });

  const correspondingAuthors = authors
    .filter((a) => Boolean(a.isCorresponding))
    .map((a) => ({
      fullName: a.fullName,
      academicDegree: a.academicDegree || '',
      designation: a.designation || '',
      department: a.department,
      institution: a.institution || '',
      country: a.country || '',
      email: showEmail ? a.email || '' : '',
    }));

  const emailEntries = showEmail
    ? authors
        .filter((a) => Boolean(a.email))
        .map((a) => ({ fullName: a.fullName, email: a.email! }))
    : [];

  const designationEntries = authors
    .filter((a) => Boolean(a.designation))
    .map((a) => ({ fullName: a.fullName, designation: a.designation! }));

  const plainAuthorsText = bylineItems
    .map((item) => {
      const markers: string[] = [];
      if (item.showAffiliationNumber) markers.push(String(item.affiliationNumber));
      if (item.isCorresponding) markers.push('*');
      return markers.length > 0 ? `${item.fullName} [${markers.join(',')}]` : item.fullName;
    })
    .join(', ');

  const plainAffiliationsText = affiliationLines
    .map((line) => (line.showNumber ? `[${line.number}] ${line.formatted}` : line.formatted))
    .join(' ; ');

  return {
    hasAuthors: true,
    multipleAuthors: authors.length > 1,
    useSuperscripts,
    bylineItems,
    affiliationLines,
    authorBlocks,
    correspondingAuthors,
    emailEntries,
    designationEntries,
    plainAuthorsText,
    plainAffiliationsText,
    missingAuthorWarning: null,
  };
}
