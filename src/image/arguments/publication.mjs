export default function imagePublication(args) {
  return { pushImage: args.has("push") };
}
