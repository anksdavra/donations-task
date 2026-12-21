export type Donation = { phone: string; donationId: string };

export function parseDonation(body?: string): Donation | undefined {
  if (!body) return;

  try {
    const { phone, donationId } = JSON.parse(body);
    if (typeof phone !== 'string' || !/^\+[1-9]\d{7,14}$/.test(phone)) return;
    if (typeof donationId !== 'string' || !/^[\w-]{1,64}$/.test(donationId)) return;

    return { phone, donationId };
  } catch {
    return;
  }
}
