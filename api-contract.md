# API Contract

> Last updated: <!-- YYYY-MM-DD -->

Base URL: `<!-- e.g. http://localhost:3000/api -->`

## Conventions

- Content-Type: `application/json`
- Error format: `{ "error": string, "details"?: object }`
- IDs: `<!-- e.g. UUID strings -->`

## Endpoints

<!-- Agent: append new endpoints when routes change -->

### Tickets

#### `GET /tickets`

List all tickets.

**Response `200`**

```json
{
  "tickets": [
    {
      "id": "string",
      "title": "string",
      "description": "string",
      "status": "open | in_progress | closed",
      "priority": "low | medium | high",
      "createdAt": "ISO-8601",
      "updatedAt": "ISO-8601"
    }
  ]
}
```

#### `GET /tickets/:id`

Get a single ticket by ID.

**Response `200`** — ticket object  
**Response `404`** — ticket not found

#### `POST /tickets`

Create a new ticket.

**Request body**

```json
{
  "title": "string (required)",
  "description": "string (optional)",
  "priority": "low | medium | high (optional, default: medium)"
}
```

**Response `201`** — created ticket object  
**Response `400`** — validation error

#### `PATCH /tickets/:id`

Update a ticket (partial).

**Request body** — any subset of updatable fields

**Response `200`** — updated ticket object  
**Response `404`** — ticket not found

#### `DELETE /tickets/:id`

Delete a ticket.

**Response `204`** — no content  
**Response `404`** — ticket not found

## Error Responses

| Status | When |
|--------|------|
| `400` | Invalid request body or parameters |
| `404` | Resource not found |
| `500` | Internal server error |

## Changelog

| Date | Change |
|------|--------|
| <!-- YYYY-MM-DD --> | Initial scaffold |
