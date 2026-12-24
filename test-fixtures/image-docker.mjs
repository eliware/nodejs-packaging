export default function imageDockerFixture({ spawnSync, baseDigest, version, registryDigest }) {
  function scenario(overrides = {}) {
    let pushIndex = 0;
    spawnSync.mockImplementation((command, args) => {
      if (args[0] === "pull") return overrides.pull || { status: 0 };
      if (args[0] === "image" && args[2] === "quay.io/centos/centos:stream10")
        return (
          overrides.baseInspect || {
            status: 0,
            stdout: JSON.stringify([{ RepoDigests: [baseDigest] }]),
          }
        );
      if (args[0] === "image" && args[2]?.includes("centos10-node26:"))
        return {
          status: 0,
          stdout: JSON.stringify([
            { RepoDigests: [`ghcr.io/eliware/centos10-node26@${registryDigest}`] },
          ]),
        };
      if (args[0] === "build") return overrides.build || { status: 0 };
      if (args[0] === "run") {
        const commandName = args[args.indexOf("--entrypoint") + 1];
        return (
          overrides[commandName] || {
            status: 0,
            stdout: commandName === "node" ? `v${version}\n` : "12.2.3\n",
          }
        );
      }
      if (args[0] === "tag") return overrides.tag || { status: 0 };
      if (args[0] === "push")
        return (
          overrides.pushes?.[pushIndex++] ||
          overrides.push || { status: 0, stdout: `digest: ${registryDigest}\n` }
        );
      return { status: 0, stdout: JSON.stringify([{ Id: "sha256:local" }]) };
    });
  }

  function successful() {
    spawnSync.mockImplementation((command, args) => {
      if (args[0] === "image" && args[2] === "quay.io/centos/centos:stream10")
        return { status: 0, stdout: JSON.stringify([{ RepoDigests: [baseDigest] }]), stderr: "" };
      if (args[0] === "image" && args[2]?.includes("centos10-node26:"))
        return {
          status: 0,
          stdout: JSON.stringify([
            {
              Id: "sha256:local",
              RepoDigests: [`ghcr.io/eliware/centos10-node26@${registryDigest}`],
            },
          ]),
          stderr: "",
        };
      if (args[0] === "image" && args[2] !== "quay.io/centos/centos:stream10")
        return { status: 0, stdout: JSON.stringify([{ Id: "sha256:local" }]), stderr: "" };
      if (args[0] === "run") {
        const commandName = args[args.indexOf("--entrypoint") + 1];
        return {
          status: 0,
          stdout: commandName === "node" ? `v${version}\n` : "12.2.3\n",
          stderr: "",
        };
      }
      if (args[0] === "push")
        return { status: 0, stdout: `digest: ${registryDigest}\n`, stderr: "" };
      return { status: 0, stdout: "", stderr: "" };
    });
  }

  return { scenario, successful };
}
