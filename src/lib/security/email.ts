type EmailMessage = { to: string; subject: string; actionUrl: string };

export async function sendActionEmail(message: EmailMessage): Promise<boolean> {
  if (process.env.NODE_ENV === "development") {
    console.info("BookWise transactional email", message);
    return true;
  }
  return false;
}
