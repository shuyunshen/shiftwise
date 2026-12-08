# ShiftWise

**Work Smarter. Plan Better.**

ShiftWise is a full-stack workforce scheduling and decision support application designed to help students and part-time employees manage work schedules, track weekly hours, and estimate earnings.

## Live Demo

https://shuyunshen.github.io/shiftwise/

## Features

- **User Authentication:** Secure sign-in through GitHub OAuth.
- **Shift Management:** Add, edit, and delete work shifts, including unpaid breaks.
- **Weekly Dashboard:** Track total working hours, estimated earnings, and remaining available hours.
- **Customizable Settings:** Adjust the weekly working-hour limit and the starting day of the workweek.
- **Shift Simulator:** Evaluate how an additional shift would affect weekly hours and estimated earnings before committing to it.
- **Persistent Storage:** Save and retrieve personal shift records through Supabase.
- **Week Navigation:** Review previous and upcoming workweeks.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, CSS |
| Build Tool | Vite |
| Backend | Supabase |
| Database | PostgreSQL |
| Authentication | GitHub OAuth |
| Deployment | GitHub Pages |
| CI/CD | GitHub Actions |

## Project Motivation

ShiftWise was inspired by the real-world challenges of balancing academic responsibilities with part-time employment. The application combines schedule management, quantitative analysis, and what-if simulation to support informed scheduling decisions.

## Getting Started

1. Clone the repository.
2. Install dependencies using `npm install`.
3. Create a `.env.local` file with the following environment variables:

   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
   ```

4. Configure the Supabase database and GitHub OAuth authentication.
5. Start the development server using `npm run dev`.

## Limitations

- Earnings are estimates before taxes and do not account for overtime premiums.
- Overnight shifts are assigned to their starting date.
- Custom scheduling settings are not currently persisted.
- Weekly hour limits are planning tools rather than legal compliance guarantees.

## Author

Shuyun Shen

University of South Dakota

Computer Science & Mathematics

Developed as a final project for Rich Internet Applications.