# eventy-mobile

## Architecture

Mobile client for Eventy built with Expo React Native, TypeScript, and TanStack Query.

### Mobile design

- Screen-first navigation with feature-owned state and API hooks
- Shared mobile UI components separated from feature modules
- Common API client aligned with backend contracts
- Query layer handles caching, retries, and background refresh

### Main areas

- Auth and onboarding
- Event discovery and event details
- Ticket purchase tracking
- Invoice and e-ticket access
- User profile
- Admin tools if mobile admin scope is later required

## Folder Structure

```text
eventy-mobile/
  app/
  src/
    components/
      ui/
      layout/
    features/
      auth/
      events/
      orders/
      payments/
      invoices/
      tickets/
      profile/
    lib/
      api/
      env/
      query/
      utils/
    hooks/
    store/
    types/
  assets/
  tests/
```
