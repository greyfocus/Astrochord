declare const brand: unique symbol;

/** A type made distinct from its base type, so a Midi is not just any number. */
export type Brand<T, Name extends string> = T & { readonly [brand]: Name };
