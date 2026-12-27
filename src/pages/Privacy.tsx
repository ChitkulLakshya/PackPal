import PageHeader from "@/components/PageHeader";

const SECTIONS = [
  { title: "Without an account", text: "Your trips are stored in this browser and are not sent to our server. Clearing your browser data deletes them." },
  { title: "With an account", text: "We store your name, email address, a scrambled (hashed) version of your password, and your trips, so that you can open them on other devices. You can delete your account and everything in it on the account page at any time." },
  { title: "When you log out", text: "Trips that reached your account are removed from this browser. Changes that could not be sent yet stay here until you log in again." },
  { title: "Shared links", text: "A shared list is packed into the link itself and is not stored by us. Anyone with the link can read it: the places, dates and items. Your notes, traveller names and packing progress are left out. A link cannot be withdrawn once you have sent it." },
  { title: "Your location", text: "We ask for it only when you press “Use my location”, and use it to add your city as a stop." },
  { title: "Other services", text: "To work, your browser talks directly to Open-Meteo (weather and city search) and OpenStreetMap and OSRM (maps, landmarks and routes). They receive your IP address and the places you look up. The team photos on the home page come from GitHub." },
  { title: "Tracking", text: "There are no ads and no analytics." },
];

const Privacy = () => (
  <div className="container max-w-3xl px-4 py-12">
    <PageHeader title="Privacy">What PackPal keeps, where it goes and how to remove it.</PageHeader>
    <div className="space-y-8">
      {SECTIONS.map((s) => (
        <section key={s.title}>
          <h2 className="text-xl font-bold">{s.title}</h2>
          <p className="mt-1 leading-relaxed text-muted-foreground">{s.text}</p>
        </section>
      ))}
    </div>
  </div>
);

export default Privacy;
