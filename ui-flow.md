# UI Flow

> Last updated: <!-- YYYY-MM-DD -->

## Screen Map

```
<!-- e.g.
Home (Ticket List) → Ticket Detail → Edit Ticket
                  → Create Ticket
-->
```

## Screens

### Ticket List

**Route:** `<!-- e.g. / or /tickets -->`

**Purpose:** Show all tickets with key fields at a glance.

**Elements:**
- Table or card list (title, status, priority, date)
- "Create ticket" button
- Click row → Ticket Detail

**States:**
- Loading
- Empty (no tickets yet)
- Error

---

### Ticket Detail

**Route:** `<!-- e.g. /tickets/:id -->`

**Purpose:** View full ticket information.

**Elements:**
- Title, description, status, priority, timestamps
- Edit / Delete actions
- Back to list

---

### Create Ticket

**Route:** `<!-- e.g. /tickets/new -->`

**Purpose:** Create a new ticket.

**Elements:**
- Form: title (required), description, priority
- Submit / Cancel

**Validation:**
- Title required
- Show inline errors

---

### Edit Ticket

**Route:** `<!-- e.g. /tickets/:id/edit -->`

**Purpose:** Update ticket fields.

**Elements:**
- Pre-filled form
- Submit / Cancel

---

## User Journeys

### Create and view a ticket

1. User opens Ticket List
2. Clicks "Create ticket"
3. Fills form and submits
4. Redirected to Ticket Detail or List with new ticket visible

### Update ticket status

1. User opens Ticket Detail
2. Clicks Edit or changes status inline
3. Saves changes
4. Sees updated status on detail view

## Navigation

| From | Action | To |
|------|--------|-----|
| Ticket List | Create | Create Ticket |
| Ticket List | Select row | Ticket Detail |
| Ticket Detail | Edit | Edit Ticket |
| Create/Edit | Cancel | Ticket List or Detail |

## Related Documents

- [api-contract.md](api-contract.md)
- [acceptance-criteria.md](acceptance-criteria.md)
