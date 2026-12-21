FROM moby/buildkit:latest AS buildkit-tools

FROM ghcr.io/eliware/centos10-node26:latest

LABEL org.opencontainers.image.source="https://github.com/eliware/nodejs-packaging"

USER root
RUN dnf -y install git rpm-build rpm-sign rpm-sign-libs rpm-devel createrepo_c gnupg2 curl tar gzip xz ca-certificates skopeo && \
    dnf -y install https://dl.google.com/linux/direct/google-chrome-stable_current_x86_64.rpm && \
    dnf clean all

RUN curl -fsSL https://cli.github.com/packages/rpm/gh-cli.repo -o /etc/yum.repos.d/gh-cli.repo && \
    dnf -y install gh && gh --version && dnf clean all

COPY --from=buildkit-tools /usr/bin/buildctl /usr/local/bin/buildctl

WORKDIR /opt/nodejs-packaging
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY bin ./bin
COPY src ./src
COPY build-config ./build-config
COPY containers ./containers
COPY packaging ./packaging
COPY templates ./templates
COPY config ./config

ENV CHROME_BIN=/usr/bin/google-chrome
CMD ["node", "bin/conductor-service.mjs"]
