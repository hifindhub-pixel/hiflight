// Moteur de vols actif. « duffel » n'est activé que par le build de test (npm run build:duffel-test).
export const isDuffelEngine = process.env.NEXT_PUBLIC_FLIGHT_ENGINE === "duffel";
