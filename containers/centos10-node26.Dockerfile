# syntax=docker/dockerfile:1
ARG BASE_IMAGE_DIGEST
FROM quay.io/centos/centos@${BASE_IMAGE_DIGEST}

ARG NODE_VERSION
ARG NPM_VERSION
ARG SOURCE_SHA256
ARG BASE_IMAGE_DIGEST
ARG REPOSITORY_GENERATION

LABEL org.opencontainers.image.title="CentOS Stream 10 Node.js 26 base"
LABEL org.opencontainers.image.version="${NODE_VERSION}"
LABEL org.opencontainers.image.source="https://github.com/eliware/nodejs-packaging"
LABEL org.eliware.nodejs.source-sha256="${SOURCE_SHA256}"
LABEL org.eliware.base-image.digest="${BASE_IMAGE_DIGEST}"
LABEL org.eliware.nodejs.repository-generation="${REPOSITORY_GENERATION}"

RUN --mount=type=bind,source=eliware-node26.rpm,target=/tmp/eliware-node26.rpm,ro \
    --mount=type=bind,source=RPM-GPG-KEY-ELIWARE-NODEJS,target=/tmp/RPM-GPG-KEY-ELIWARE-NODEJS,ro \
    rpm --import /tmp/RPM-GPG-KEY-ELIWARE-NODEJS \
    && rpm --checksig --verbose /tmp/eliware-node26.rpm \
    && test "$(rpm -qp --qf '%{NAME} %{VERSION} %{ARCH}' /tmp/eliware-node26.rpm)" = "eliware-node26 ${NODE_VERSION} x86_64" \
    && dnf install -y /tmp/eliware-node26.rpm \
    && dnf clean all \
    && useradd --uid 10001 --create-home node

ENV NPM_CONFIG_PREFIX="/var/lib/eliware/nodejs26/global"
ENV PATH="/var/lib/eliware/nodejs26/global/bin:/usr/local/bin:/usr/bin:/opt/nodejs/26/current/bin:${PATH}"

USER 10001
WORKDIR /home/node
RUN test "$(node --version)" = "v${NODE_VERSION}" \
    && test "$(npm --version)" = "${NPM_VERSION}" \
    && test "$(npx --version)" = "${NPM_VERSION}"
CMD ["node"]
