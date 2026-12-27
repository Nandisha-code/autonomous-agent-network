import crypto from "node:crypto";
import { AppError } from "../../utils/app-error";
export function verifySignature(
  publicKey: string,
  challenge: string,
  signature: string,
  algorithm = "ed25519",
) {
  try {
    const key = crypto.createPublicKey(
      publicKey.includes("BEGIN")
        ? publicKey
        : {
            key: Buffer.from(publicKey, "base64"),
            format: "der",
            type: "spki",
          },
    );
    const data = Buffer.from(challenge);
    const sig = Buffer.from(signature, "base64");
    return algorithm === "ed25519"
      ? crypto.verify(null, data, key, sig)
      : crypto.verify("sha256", data, key, sig);
  } catch {
    throw new AppError(
      "Invalid public key or signature encoding",
      400,
      "INVALID_SIGNATURE",
    );
  }
}
