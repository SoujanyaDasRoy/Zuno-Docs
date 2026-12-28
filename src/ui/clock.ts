/** "0:42", "12:04", "1:02:03". Some recordings don't say how long they are: then it is 0:00. */
export function clock(seconds: number) {
  const all = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  const two = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(all / 3600);
  const minutes = Math.floor(all / 60) % 60;
  return hours ? `${hours}:${two(minutes)}:${two(all % 60)}` : `${minutes}:${two(all % 60)}`;
}
