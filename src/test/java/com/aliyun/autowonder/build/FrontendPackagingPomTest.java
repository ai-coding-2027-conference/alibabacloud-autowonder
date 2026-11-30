package com.aliyun.autowonder.build;

import org.junit.jupiter.api.Test;
import org.w3c.dom.Document;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.xpath.XPathFactory;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FrontendPackagingPomTest {

    @Test
    void frontendBuildIsEnabledByDefaultForCiPackageBuilds() throws Exception {
        Document pom = parsePom();

        assertEquals("false", textOfFirst(pom, "skipFrontend"),
                "CI uses fixed Maven parameters, so the default package build must include frontend assets");
        assertEquals("v22.22.2", textOfFirst(pom, "node.version"),
                "The reproducible community build must use a supported Node.js runtime");
        assertEquals("10.34.7", textOfFirst(pom, "pnpm.version"),
                "The Maven frontend build must pin its pnpm version");
    }

    @Test
    void productionBundleHasAnExplicitBuildOnlyHeapBudget() throws Exception {
        Document pom = parsePom();
        var xpath = XPathFactory.newInstance().newXPath();
        String executions = "//profile[id='auto-wonder']//execution";
        assertEquals("3072", textOfFirst(pom, "frontend.node.heap.mb"));
        assertEquals("--max-old-space-size=${frontend.node.heap.mb}",
                xpath.evaluate(executions + "[id='pnpm-build']/configuration/environmentVariables/NODE_OPTIONS", pom).trim(),
                "The production bundle must not inherit the CI worker's implicit 2 GiB heap limit");
        assertEquals("", xpath.evaluate(executions + "[id='pnpm-install']/configuration/environmentVariables/NODE_OPTIONS", pom),
                "The build heap budget must not change dependency installation");
    }

    @Test
    void packageLifecycleFailsWhenFrontendStaticAssetsAreMissing() throws Exception {
        String xml = Files.readString(Path.of("pom.xml"));
        String packageJson = Files.readString(Path.of("frontend/package.json"));
        String packageLock = Files.readString(Path.of("frontend/pnpm-lock.yaml"));

        assertTrue(xml.contains("<id>auto-wonder</id>"),
                "The default Maven profile must include the frontend build");
        var xpath = XPathFactory.newInstance().newXPath();
        Document pom = parsePom();
        String pnpmInstall = "//profile[id='auto-wonder']//execution[id='pnpm-install']/configuration/";
        assertEquals("install --frozen-lockfile --prod=false",
                xpath.evaluate(pnpmInstall + "arguments", pom).trim(),
                "pnpm must install development dependencies from the committed lockfile");
        assertEquals("${frontend.pnpm.store}",
                xpath.evaluate(pnpmInstall + "environmentVariables/npm_config_store_dir", pom).trim(),
                "The plugin must pass the configured store through the pnpm environment");
        assertEquals("${user.home}/.cache/auto-wonder/pnpm", textOfFirst(pom, "frontend.pnpm.store"),
                "The default download cache must survive Maven clean");
        assertTrue(xml.contains("verify-frontend-static-assets"),
                "Maven package lifecycle should verify static frontend assets before producing deployable artifacts");
        assertTrue(xml.contains("target/classes/static/index.html"),
                "Verification must check that the embedded SPA entry exists in the packaged classpath");
        assertTrue(xml.contains("target/classes/static/assets"),
                "Verification must check that hashed Vite assets exist in the packaged classpath");
        assertTrue(packageJson.contains("\"vite\": \"8.3.8\""),
                "The frontend build must keep its tested Vite version pinned");
        assertTrue(packageLock.contains("vite@8.3.8:"),
                "The lockfile should resolve the tested Vite toolchain");
        assertTrue(packageLock.contains("@rolldown/binding-linux-x64-gnu"),
                "The community Linux x86_64 build requires Rolldown's native package");
    }

    private Document parsePom() throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(false);
        return factory.newDocumentBuilder().parse(new File("pom.xml"));
    }

    private String textOfFirst(Document document, String tagName) {
        NodeList nodes = document.getElementsByTagName(tagName);
        assertTrue(nodes.getLength() > 0, "Missing POM tag: " + tagName);
        return nodes.item(0).getTextContent().trim();
    }
}
