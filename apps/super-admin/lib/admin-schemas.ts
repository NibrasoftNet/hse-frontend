import { z } from 'zod';

/**
 * The validation schemas of the administrative forms.
 *
 * The schemas validate the form with Zod before the values reach the API, so
 * the screens report the problems of a form the same way they report the
 * problems of a request.
 */

/** The business roles a member can hold. */
export const roleSchema = z.enum([
  'SUPERADMIN',
  'INITIATOR',
  'APPROVER',
  'CONTRACTOR',
]);

export const roleOptions = [
  { value: 'SUPERADMIN', label: 'Super Admin' },
  { value: 'INITIATOR', label: 'Initiator' },
  { value: 'APPROVER', label: 'Approver' },
  { value: 'CONTRACTOR', label: 'Contractor' },
] as const;

/** The roles a client organization can grant. */
export const clientRoleOptions = roleOptions.filter(
  (role) => role.value !== 'CONTRACTOR',
);

export const categoryTypeOptions = [
  { value: 'hazard', label: 'Hazard' },
  { value: 'environmental', label: 'Environmental' },
] as const;

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  slug: z
    .string()
    .trim()
    .min(1, 'Enter a slug.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Use lowercase letters, digits and single dashes.',
    ),
  type: z.enum(['hazard', 'environmental']),
  parentId: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0, 'Use zero or a positive number.'),
  active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const invitationSchema = z.object({
  email: z.email('Enter a valid email address.'),
  organizationId: z.string().min(1, 'Select an organization.'),
  role: roleSchema,
  projectIds: z.array(z.string()).min(1, 'Select at least one project.'),
});

export type InvitationFormValues = z.infer<typeof invitationSchema>;

export const userCreateSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  email: z.email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(128, 'Use no more than 128 characters.'),
  organizationId: z.string().min(1, 'Select an organization.'),
  role: roleSchema,
});

export type UserCreateFormValues = z.infer<typeof userCreateSchema>;

export const userUpdateSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  organizationId: z.string().min(1, 'Select an organization.'),
  role: roleSchema,
});

export type UserUpdateFormValues = z.infer<typeof userUpdateSchema>;

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  description: z.string().trim().optional(),
  location: z.string().trim().optional(),
  clientId: z.string().min(1, 'Select the client organization.'),
  contractorId: z.string().min(1, 'Select the contractor organization.'),
  active: z.boolean(),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;
