import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";

/**
 * A strip across the top of every page, signed in or not, saying this is a
 * testing environment and every record in it is made up. The demo account
 * also gets a note that it is read-only, so nobody wonders why Save does
 * nothing.
 *
 * It scrolls away with the page rather than sticking: the app header is
 * sticky at the top too, and two sticky bars at top 0 overlap.
 */
export default async function TestEnvironmentBanner() {
  const session = await getServerSession(authOptions);
  const demo = isDemoUser(session?.user);

  return (
    <div
      role="note"
      className="bg-gold-400 px-4 py-2 text-center text-sm font-semibold text-navy-900"
    >
      Test environment: all data shown here is fictitious and used for testing only.
      {demo && (
        <span className="font-normal">
          {" "}
          You&apos;re in a read-only demo account, so changes are turned off.
        </span>
      )}
    </div>
  );
}
