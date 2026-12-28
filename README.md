# TutorHub

## Project Overview

TutorHub is a mobile peer tutoring application developed using React Native, Expo, and TypeScript. It helps students find available tutoring sessions, book sessions, manage their bookings, and connect with fellow students for academic support.

## Features

- User registration, login, and logout
- Browse available tutoring sessions
- Search sessions by subject and tutor
- Filter sessions by category
- View detailed tutoring session information
- Book tutoring sessions
- View and cancel personal bookings
- Booking conflict detection
- Location-based check-in within 200 meters
- Local notification reminders
- Upload and manage profile pictures
- Persistent search filters and profile picture
- Loading indicators and error handling
- Retry option when loading sessions fails

## Technologies Used

| Technology | Purpose |
|---|---|
| React Native | Mobile application development |
| Expo | Development and build tools |
| TypeScript | Type safety |
| Supabase | Authentication, database, and storage |
| React Navigation | Screen navigation |
| TanStack React Query | Server data fetching and mutations |
| Zustand | Application state management |
| AsyncStorage | Persistent local storage |
| Jest | Automated testing |
| React Native Testing Library | Component testing |

## Application Screenshots

Add screenshots of the actual running application in a folder named `screenshots`.

Recommended screenshot filenames:

- `screenshots/login.png`
- `screenshots/sessions.png`
- `screenshots/session-details.png`
- `screenshots/bookings.png`
- `screenshots/profile.png`

## Project Structure

```text
TutorHub/
├── assets/
├── src/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── hooks/
│   ├── navigation/
│   ├── screens/
│   ├── services/
│   ├── store/
│   ├── types/
│   ├── utils/
│   └── __tests__/
├── supabase/
├── App.tsx
├── app.json
├── eas.json
├── jest.config.js
├── package.json
├── .env.example
└── README.md
```

## Navigation Structure

The application uses React Navigation.

- **Login:** Handles user authentication.
- **Register:** Allows new users to create an account.
- **MainTabs:** Provides the main application navigation.
  - **Sessions:** Browse and search tutoring sessions.
  - **My Bookings:** View and manage personal bookings.
  - **Profile:** Manage personal information and profile pictures.
- **SessionDetails:** Displays information about a selected tutoring session.
- **BookingFormModal:** Allows users to submit a tutoring booking.

## State Management

### Zustand

Zustand manages local application state.

- `useFilterStore`: Stores search and category filters.
- `useProfileStore`: Stores the profile picture URI.

Both stores use Zustand persistence with AsyncStorage.

### TanStack React Query

TanStack React Query handles server-related data, including tutoring sessions and booking operations.

### Supabase

Supabase handles user authentication, database operations, and profile picture storage.

## Booking Conflict Rule

TutorHub checks whether a student has an overlapping booking on the same day.

Two sessions are considered conflicting when their time periods overlap. Sessions that only touch at the end time are not considered overlapping.

## Additional Enhancements

TutorHub includes location-based check-in and local notification reminders.

Students can check in when they are within 200 meters of the tutoring location. They can also schedule a local reminder for their upcoming tutoring session.

## Installation and Setup

1. Clone or download the repository.
2. Open the project folder in Visual Studio Code.
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file in the project root using `.env.example` as a guide.

Add your Supabase credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

5. Start the application:

```bash
npx expo start
```

## Testing

Run automated tests:

```bash
npm test
```

Check TypeScript:

```bash
npx tsc --noEmit
```

### Verification Status

Final test results will be updated after running the automated tests and TypeScript check.

## Bug Report and Troubleshooting

### Issue: Cancel Booking Button Did Not Work

**Problem:** The cancel booking function did not successfully remove the user's booking.

**Solution:**

1. Checked the Supabase delete operation.
2. Reviewed the database permissions.
3. Added a Row Level Security DELETE policy that allows authenticated users to delete only their own bookings.
4. Tested the cancellation function again.

**Result:** The cancellation function worked after the database permission was corrected.

## Demo Account

- Email: [Insert demo account email]
- Password: [Use a test account password during demonstration]

Do not publish personal account credentials in the repository.

## Android Preview Build

The Android preview APK will be generated using Expo Application Services (EAS).

Before building, configure the EAS project and verify the build profile.

Build command:

```bash
eas build --platform android --profile preview
```

## Project Status

TutorHub includes authentication, tutoring session management, booking functionality, profile management, and Supabase integration.

The project still requires final verification, actual application screenshots, and Android preview build preparation before submission.