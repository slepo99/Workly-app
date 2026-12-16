# Roles and Access Control (RBAC)

This document records the agreed Workly authorization rules and is the reference for server-side access checks.

## Role permissions

| Resource or action              | Superadmin                                                           | Admin                                                                        | Manager                                                                                                                    | Worker                                                                                 |
| ------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Projects                        | Full access to all projects: view, create, update, and delete        | Full access to all projects: view, create, update, and delete                | Can create projects and fully manage projects they belong to                                                               | Can only view projects they belong to; cannot create projects                          |
| Tasks                           | Full access to all tasks                                             | Full access to all tasks                                                     | In projects they belong to, can view, create, update, and delete any task, whether or not assigned to it                   | Can only view tasks assigned to them; cannot create tasks                              |
| Project members                 | Can add, remove, and change project roles for members in any project | Can add, remove, and change project roles for members in any project         | In their own projects, can add any existing user, remove other members, and change project roles; cannot remove themselves | Cannot manage project members                                                          |
| Task assignees                  | Can assign or remove assignees on any task                           | Can assign or remove assignees on any task                                   | In their own projects, can assign or remove task assignees                                                                 | Cannot assign or remove task assignees                                                 |
| Meetings                        | Can access, update, or delete only meetings they participate in      | Can access, update, or delete only meetings they participate in              | Can view only meetings they participate in; can update or delete meetings they created                                     | Can view only meetings they participate in; can update or delete meetings they created |
| Own profile                     | Can update                                                           | Can update                                                                   | Can update all profile fields except role                                                                                  | Can update all profile fields except role                                              |
| Another user's profile          | Can view, update, delete, and change the user's role                 | Can view, update, and delete; role changes are restricted by the rules below | Cannot update or delete                                                                                                    | Cannot update or delete                                                                |
| Create or delete user accounts  | Allowed                                                              | Allowed                                                                      | Not allowed                                                                                                                | Not allowed                                                                            |
| Tasks shown on a user's profile | Can see all tasks assigned to that user                              | Can see all tasks assigned to that user                                      | Can see that user's tasks from projects the manager belongs to                                                             | Can see only tasks where both the signed-in worker and viewed user are assignees       |

## User role changes

- A superadmin can assign any role to any user.
- An admin can change a user's role only when the target user is a manager or worker. An admin cannot change the role of another admin or a superadmin, and cannot assign the admin or superadmin role.
- An admin may change their own role to manager or worker. After doing so, they lose admin permissions and cannot restore the admin role themselves. A superadmin must restore it.
- Managers and workers cannot change user roles.

## Project and task rules

- A manager has full control within every project they belong to: edit or delete the project; create, edit, or delete any task in it; add or remove project members; change project-level member roles; and assign or remove task assignees.
- A manager can add any existing user to their project. Task assignees must be members of that project.
- The project creator is automatically added as a project member.
- A manager cannot remove themselves from a project. Another manager in that project, an admin, or a superadmin can remove them.
- A worker can view only projects they belong to and tasks assigned to them. Workers retain the ability to change the status of tasks assigned to them.
- Project-page visibility does not grant access to unrelated projects, tasks, or meetings.

## Meeting rules

- No role grants access to a meeting by itself. A user must be a meeting participant to view it.
- The meeting creator and explicitly added attendees are participants.
- Admins and superadmins can update or delete a meeting only if they are participants.
- Managers and workers can update or delete only meetings they created.

## User profile task visibility

- Admins and superadmins can see all tasks assigned to the viewed user.
- Managers can see the viewed user's tasks only from projects where the manager is a member.
- Workers can see only tasks where both the signed-in worker and viewed user are assigned.
- Viewing a user's profile does not grant broader access to projects, tasks, or meetings.

## Scope note

These rules describe role and project-based access in the current single-workspace model. If organization-level isolation is introduced, organization membership must become an additional mandatory boundary for every role and query. Company admins would be scoped to their organization; any platform-wide superadmin access would need to be explicitly defined as an exception.
