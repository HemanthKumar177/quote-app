// Jenkins reads this file from the repository on every build.
pipeline {
  agent any

  options {
    // Only one build at a time.
    disableConcurrentBuilds()
  }

  triggers {
    // Check the repository for new commits every five minutes.
    pollSCM('H/5 * * * *')
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'git log --oneline -1'
      }
    }

    stage('Test backend') {
      steps {
        sh 'docker build --target test -t quote-api:test backend'
        sh 'docker run --rm quote-api:test'
      }
    }

    stage('Build images') {
      steps {
        sh 'docker build -t quote-api:build-${BUILD_NUMBER} backend'
        sh 'docker build -t quote-web:build-${BUILD_NUMBER} frontend'
      }
    }
  }

  post {
    always {
      sh 'docker image rm quote-api:test || true'
    }
    success {
      echo "Built quote-api:build-${env.BUILD_NUMBER} and quote-web:build-${env.BUILD_NUMBER}"
    }
    failure {
      echo 'The build failed. Open the stage that is red in the console log and read its first error line.'
    }
  }
}
