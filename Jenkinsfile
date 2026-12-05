pipeline {
    agent any

    environment {
        REGISTRY    = 'k8projectacr2xtihl.azurecr.io'
        IMAGE_NAME  = 'web' 
        IMAGE_TAG   = "${env.GIT_COMMIT.take(7)}"
        DEPLOY_REPO = 'https://github.com'
    }

    stages {
        stage('Install & Run Tests') {
            steps {
                sh 'npm ci'
                sh 'npm run lint --if-present'
                sh 'npm test --if-present'
                sh 'npm audit --audit-level=high || true'
            }
        }

        stage('Build & Scan Docker Image') {
            steps {
                sh "docker build -t ${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG} ."
                sh "trivy image --exit-code 0 --severity HIGH,CRITICAL ${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG} || true"
            }
        }

        stage('Push to ACR') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'acr-credentials', usernameVariable: 'ACR_USER', passwordVariable: 'ACR_PASS')]) {
                    sh "echo \$ACR_PASS | docker login ${REGISTRY} -u \$ACR_USER --password-stdin"
                    sh "docker push ${REGISTRY}/${IMAGE_NAME}:${IMAGE_TAG}"
                }
            }
        }

        stage('Update GitOps Deploy Repo') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'github-pat', usernameVariable: 'GIT_USER', passwordVariable: 'GIT_PASS')]) {
                    sh """
                        rm -rf deploy-repo
                        git clone https://\${GIT_USER}:\${GIT_PASS}@${DEPLOY_REPO} deploy-repo
                        cd deploy-repo
                        sed -i 's/tag:.*/tag: "${IMAGE_TAG}"/' charts/${IMAGE_NAME}/values.yaml
                        git config user.name "Jenkins CI"
                        git config user.email "jenkins@local"
                        git add charts/${IMAGE_NAME}/values.yaml
                        git commit -m "ci(${IMAGE_NAME}): update image to ${IMAGE_TAG}" || echo "No changes"
                        git push
                    """
                }
            }
        }
    }
}
