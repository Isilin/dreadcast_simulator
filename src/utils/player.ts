/** A player as shown everywhere: the name of the character, then its id. */
export const formatPlayer = ({
  name,
  dreadcastId,
}: {
  name: string;
  dreadcastId: string;
}) => `${name} (${dreadcastId})`;
